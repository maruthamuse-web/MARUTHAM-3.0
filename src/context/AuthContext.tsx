import { deleteApp, initializeApp } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from "firebase/auth";
import { doc, getDoc, getDocFromServer, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import firebaseConfig from "../../firebase-applet-config.json";
import { findDistrictGeo } from "../data/indiaLocations";
import { setInMemoryAuthToken } from "../services/apiClient";
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  FIREBASE_PROJECT_ID,
  googleProvider,
  handleFirestoreError,
  OperationType,
  sanitizeText,
  testConnection,
  timestampToIso,
  type ConnectionStatusResult,
} from "../services/firebase";
import { ensureInitialCatalogSeeded, logAdminActivityInFirebase } from "../services/firestoreService";
import {
  syncFarmerProfileAndFarmInFirebase,
  type FarmerProfileInput,
} from "../services/personalizedFirestoreService";
import {
  clearActiveSessionStorage,
  logAuthActivityEventInFirebase,
  recordConfirmedLogoutInFirebase,
  startUserSessionInFirebase,
  touchActiveSessionHeartbeat,
} from "../services/sessionService";
import type {
  AuthUser,
  LandOwnershipType,
  PreferredLanguage,
  RationCardCategory,
  UserRole,
} from "../types/marutham";

export interface RegisterFarmerPayload {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  state: string;
  district: string;
  taluk?: string;
  village?: string;
  pinCode?: string;
  preferredLanguage: PreferredLanguage;
  farmSizeAcres: number;
  soilType?: string;
  irrigationAvailability?: string;
  mainCrops: string[];
  farmingType: string;
  farmerCategory?: string;
  incomeBracket?: string;
  landOwnershipType?: LandOwnershipType;
  rationCardCategory?: RationCardCategory;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  connectionStatus: ConnectionStatusResult;
  refreshConnectionStatus: () => Promise<ConnectionStatusResult>;
  login: (email: string, password: string, portal: "farmer" | "admin") => Promise<AuthUser>;
  loginWithGoogle: (portal: "farmer" | "admin") => Promise<AuthUser>;
  registerFarmer: (payload: RegisterFarmerPayload) => Promise<AuthUser>;
  updateFarmerProfile: (payload: FarmerProfileInput) => Promise<AuthUser>;
  createAdminAccount: (payload: {
    email: string;
    password: string;
    fullName: string;
    role: "admin" | "super_admin";
  }) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<{ message: string }>;
  resendVerificationEmail: () => Promise<void>;
  reloadCurrentUser: () => Promise<AuthUser | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function pendingProfileStorageKey(uid: string): string {
  return `marutham_pending_farmer_${uid}`;
}

function savePendingFarmerProfile(uid: string, payload: RegisterFarmerPayload) {
  try {
    sessionStorage.setItem(pendingProfileStorageKey(uid), JSON.stringify(payload));
  } catch {
    // ignore storage quota
  }
}

function consumePendingFarmerProfile(uid: string): RegisterFarmerPayload | null {
  try {
    const raw = sessionStorage.getItem(pendingProfileStorageKey(uid));
    if (!raw) return null;
    sessionStorage.removeItem(pendingProfileStorageKey(uid));
    return JSON.parse(raw) as RegisterFarmerPayload;
  } catch {
    return null;
  }
}

function formatFirebaseAuthError(err: unknown, portal?: "farmer" | "admin"): string {
  const code = (err as { code?: string })?.code || "";
  const currentHost = typeof window !== "undefined" ? window.location.hostname : "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return portal === "admin"
        ? 'No matching password login found for this email. Your administrator account (maruthamuse@gmail.com) uses Google Sign-In — please click "Continue with Google (Admin)" above.'
        : "Invalid email address or password. If you signed up with Google, please use Continue with Google or click Forgot password?.";
    case "auth/email-already-in-use":
      return "An account with this email address already exists.";
    case "auth/weak-password":
      return "Password must be at least 6 characters (8+ recommended for administrators).";
    case "auth/operation-not-allowed":
      return "Email/Password sign-in is not enabled in Firebase Console (Authentication → Sign-in method → Email/Password). Please use Continue with Google instead.";
    case "auth/popup-blocked":
      return "Sign-in popup was blocked by your browser. Please allow popups for this site and click Continue with Google again.";
    case "auth/cancelled-popup-request":
      return "A sign-in window is already open. Please finish or close it and try again.";
    case "auth/popup-closed-by-user":
      return "Google sign-in popup was closed before completing.";
    case "auth/too-many-requests":
      return "Too many attempts. Firebase temporarily rate-limited requests — please wait 1–2 minutes and check your inbox (including Spam) before trying again.";
    case "auth/unauthorized-domain":
      return currentHost
        ? `Domain "${currentHost}" is not authorized yet in Firebase Console → Authentication → Settings → Authorized domains.`
        : "This domain needs to be added to Firebase Console → Authentication → Settings → Authorized domains.";
    default:
      return err instanceof Error ? err.message : "Authentication failed.";
  }
}

const inFlightResolveMap = new Map<string, Promise<AuthUser>>();
const lastVerificationSentAtByUid = new Map<string, number>();
const VERIFICATION_COOLDOWN_MS = 60_000;

async function resolveAndSyncUser(
  fbUser: FirebaseUser,
  extraProfile?: Partial<RegisterFarmerPayload>
): Promise<AuthUser> {
  if (!extraProfile) {
    const existingPromise = inFlightResolveMap.get(fbUser.uid);
    if (existingPromise) {
      return existingPromise;
    }
  }

  const run = resolveAndSyncUserInternal(fbUser, extraProfile).finally(() => {
    if (!extraProfile) {
      inFlightResolveMap.delete(fbUser.uid);
    }
  });

  if (!extraProfile) {
    inFlightResolveMap.set(fbUser.uid, run);
  }
  return run;
}

async function resolveAndSyncUserInternal(
  fbUser: FirebaseUser,
  extraProfile?: Partial<RegisterFarmerPayload>
): Promise<AuthUser> {
  const uid = fbUser.uid;
  const email = (fbUser.email || "").trim().toLowerCase();
  const isBootstrappedAdmin = fbUser.emailVerified && email === BOOTSTRAP_ADMIN_EMAIL;
  const defaultDisplayName = sanitizeText(
    extraProfile?.fullName || fbUser.displayName || email.split("@")[0] || "MARUTHAM User",
    120
  );

  // When email is not yet verified, skip Firestore writes (security rules mandate email_verified == true)
  const buildUnverifiedAuthUser = (): AuthUser => ({
    id: uid,
    email,
    fullName: defaultDisplayName,
    role: "farmer",
    permissions: ["farmer:read"],
    emailVerified: false,
    district: extraProfile?.district || "",
    state: extraProfile?.state || "",
    taluk: extraProfile?.taluk || "",
    village: extraProfile?.village || "",
    pinCode: extraProfile?.pinCode || "",
    preferredLanguage: extraProfile?.preferredLanguage || "English",
    phone: extraProfile?.phone || "",
    farmSizeAcres: extraProfile?.farmSizeAcres || 0,
    soilType: extraProfile?.soilType || "",
    irrigationAvailability: extraProfile?.irrigationAvailability || "",
    mainCrops: extraProfile?.mainCrops || [],
    farmingType: extraProfile?.farmingType || "",
    farmerCategory: extraProfile?.farmerCategory || "",
    incomeBracket: extraProfile?.incomeBracket || "",
    landOwnershipType: extraProfile?.landOwnershipType || "Owner",
    rationCardCategory: extraProfile?.rationCardCategory || "Prefer not to say",
    accountStatus: "active",
    profileCompleted: false,
  });

  if (!fbUser.emailVerified) {
    return buildUnverifiedAuthUser();
  }

  // Ensure the active Firebase client & JWT token actually carry email_verified == true
  if (!auth.currentUser || auth.currentUser.uid !== uid) {
    return buildUnverifiedAuthUser();
  }

  try {
    const tokenRes = await fbUser.getIdTokenResult();
    if (tokenRes.claims.email_verified !== true) {
      const freshToken = await fbUser.getIdToken(true);
      setInMemoryAuthToken(freshToken);
      const refreshedRes = await fbUser.getIdTokenResult();
      if (refreshedRes.claims.email_verified !== true) {
        return buildUnverifiedAuthUser();
      }
    }
  } catch {
    return buildUnverifiedAuthUser();
  }

  if (!auth.currentUser || auth.currentUser.uid !== uid) {
    return buildUnverifiedAuthUser();
  }

  let role: UserRole = "farmer";
  let permissions = ["farmer:read", "farmer:write_own"];

  if (isBootstrappedAdmin) {
    role = "super_admin";
    permissions = ["datasets:manage", "schemes:manage", "content:manage", "users:manage", "admins:manage"];
    const adminRef = doc(db, "admins", uid);
    try {
      let adminSnap;
      try {
        adminSnap = await getDocFromServer(adminRef);
      } catch {
        adminSnap = await getDoc(adminRef);
      }
      if (!adminSnap.exists()) {
        await setDoc(adminRef, {
          uid,
          email,
          fullName: defaultDisplayName,
          role: "super_admin",
          permissions,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const existingAdmin = adminSnap.data();
        if (existingAdmin.role !== "super_admin" || existingAdmin.email !== email) {
          await updateDoc(adminRef, {
            email,
            fullName: defaultDisplayName,
            role: "super_admin",
            permissions,
            updatedAt: serverTimestamp(),
          });
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `admins/${uid}`);
    }
  } else {
    try {
      const adminSnap = await getDoc(doc(db, "admins", uid));
      if (adminSnap.exists()) {
        const adminData = adminSnap.data();
        role = (adminData.role as UserRole) || "admin";
        permissions = Array.isArray(adminData.permissions)
          ? adminData.permissions.map(String)
          : ["datasets:manage", "schemes:manage", "content:manage", "users:manage"];
      }
    } catch {
      // Not an admin or admins lookup skipped
    }
  }

  const userRef = doc(db, "users", uid);
  let profileData: Record<string, unknown> | null = null;
  try {
    let userSnap;
    try {
      userSnap = await getDocFromServer(userRef);
    } catch {
      userSnap = await getDoc(userRef);
    }
    if (userSnap.exists()) {
      profileData = userSnap.data();
      if (isBootstrappedAdmin && profileData.role !== "super_admin") {
        await updateDoc(userRef, {
          role: "super_admin",
          permissions,
          updatedAt: serverTimestamp(),
        });
        profileData.role = "super_admin";
        profileData.permissions = permissions;
      }
    } else {
      const stateVal = sanitizeText(extraProfile?.state || (isBootstrappedAdmin ? "Karnataka" : ""), 100);
      const districtVal = sanitizeText(extraProfile?.district || (isBootstrappedAdmin ? "Bengaluru Rural" : ""), 100);
      const geo = stateVal && districtVal ? findDistrictGeo(stateVal, districtVal) : null;
      const clampedAcres = Math.max(0, Math.min(100000, Number(extraProfile?.farmSizeAcres) || 0));
      const newProfile = {
        uid,
        email,
        fullName: defaultDisplayName,
        phone: sanitizeText(extraProfile?.phone || "", 32),
        district: districtVal,
        state: stateVal,
        taluk: sanitizeText(extraProfile?.taluk || "", 120),
        village: sanitizeText(extraProfile?.village || "", 120),
        pinCode: sanitizeText(extraProfile?.pinCode || "", 16),
        preferredLanguage: extraProfile?.preferredLanguage || "English",
        primaryCrops: (extraProfile?.mainCrops || []).slice(0, 20).map((c) => sanitizeText(c, 120)).filter(Boolean),
        farmSizeAcres: clampedAcres,
        soilType: sanitizeText(extraProfile?.soilType || "", 100),
        irrigationAvailability: sanitizeText(extraProfile?.irrigationAvailability || "", 120),
        farmingType: sanitizeText(extraProfile?.farmingType || "", 120),
        farmerCategory: sanitizeText(extraProfile?.farmerCategory || "", 100),
        incomeBracket: sanitizeText(extraProfile?.incomeBracket || "", 100),
        agroClimaticZone: sanitizeText(geo ? geo.agroClimaticZone : "", 160),
        landOwnershipType: extraProfile?.landOwnershipType || "Owner",
        rationCardCategory: extraProfile?.rationCardCategory || "Prefer not to say",
        accountStatus: "active",
        profileCompleted: Boolean(stateVal && districtVal),
        role,
        permissions,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(userRef, newProfile);
      profileData = {
        ...newProfile,
        createdAt: new Date().toISOString(),
      };
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }

  // Hydrate or auto-commit any pending registration form once email is verified
  const pending = consumePendingFarmerProfile(uid);
  const mergedInput = pending || (extraProfile?.state && extraProfile?.district ? extraProfile : null);
  let farmerDocData: Record<string, unknown> | null = null;

  if (mergedInput && mergedInput.state && mergedInput.district) {
    const synced = await syncFarmerProfileAndFarmInFirebase(uid, email, {
      fullName: mergedInput.fullName || defaultDisplayName,
      phone: mergedInput.phone,
      state: mergedInput.state,
      district: mergedInput.district,
      taluk: mergedInput.taluk,
      village: mergedInput.village,
      pinCode: mergedInput.pinCode,
      preferredLanguage: mergedInput.preferredLanguage || "English",
      totalFarmlandArea: Number(mergedInput.farmSizeAcres) || 0,
      soilType: mergedInput.soilType,
      irrigationAvailability: mergedInput.irrigationAvailability,
      mainCrops: mergedInput.mainCrops || [],
      farmingType: mergedInput.farmingType || "Conventional / Mixed Farming",
      farmerCategory: mergedInput.farmerCategory,
      incomeBracket: mergedInput.incomeBracket,
      landOwnershipType: mergedInput.landOwnershipType,
      rationCardCategory: mergedInput.rationCardCategory,
    });
    farmerDocData = synced as unknown as Record<string, unknown>;
  } else {
    try {
      const fSnap = await getDoc(doc(db, "farmers", uid));
      if (fSnap.exists()) {
        farmerDocData = fSnap.data();
      }
    } catch {
      // ignore if not created yet
    }
  }

  if (role === "admin" || role === "super_admin") {
    void ensureInitialCatalogSeeded();
  }

  const state = String(farmerDocData?.state || profileData?.state || "");
  const district = String(farmerDocData?.district || profileData?.district || "");
  const geo = state && district ? findDistrictGeo(state, district) : null;
  const accountStatus =
    profileData?.accountStatus === "disabled" || farmerDocData?.accountStatus === "disabled"
      ? "disabled"
      : "active";

  return {
    id: uid,
    email,
    fullName: String(farmerDocData?.fullName || profileData?.fullName || defaultDisplayName),
    role,
    permissions,
    emailVerified: fbUser.emailVerified,
    district,
    state,
    taluk: String(farmerDocData?.taluk || profileData?.taluk || ""),
    village: String(farmerDocData?.village || profileData?.village || ""),
    pinCode: String(farmerDocData?.pinCode || profileData?.pinCode || ""),
    preferredLanguage: ((farmerDocData?.preferredLanguage || profileData?.preferredLanguage) as PreferredLanguage) || "English",
    phone: String(farmerDocData?.phone || profileData?.phone || ""),
    farmSizeAcres: Number(farmerDocData?.totalFarmlandArea ?? profileData?.farmSizeAcres) || 0,
    soilType: String(farmerDocData?.soilType || profileData?.soilType || ""),
    irrigationAvailability: String(farmerDocData?.irrigationAvailability || profileData?.irrigationAvailability || ""),
    mainCrops: Array.isArray(farmerDocData?.mainCrops)
      ? farmerDocData.mainCrops.map(String)
      : Array.isArray(profileData?.primaryCrops)
      ? profileData.primaryCrops.map(String)
      : [],
    farmingType: String(farmerDocData?.farmingType || profileData?.farmingType || ""),
    farmerCategory: String(farmerDocData?.farmerCategory || profileData?.farmerCategory || ""),
    incomeBracket: String(farmerDocData?.incomeBracket || profileData?.incomeBracket || ""),
    agroClimaticZone: String(farmerDocData?.agroClimaticZone || profileData?.agroClimaticZone || geo?.agroClimaticZone || ""),
    landOwnershipType:
      ((farmerDocData?.landOwnershipType || profileData?.landOwnershipType) as LandOwnershipType) || "Owner",
    rationCardCategory:
      ((farmerDocData?.rationCardCategory || profileData?.rationCardCategory) as RationCardCategory) ||
      "Prefer not to say",
    accountStatus,
    lastLoginAt: profileData?.lastLoginAt ? String(profileData.lastLoginAt) : undefined,
    lastLogoutAt: profileData?.lastLogoutAt ? String(profileData.lastLogoutAt) : undefined,
    profileCompleted: Boolean(
      farmerDocData?.profileCompleted ?? profileData?.profileCompleted ?? (state && district)
    ),
    createdAt: profileData?.createdAt ? timestampToIso(profileData.createdAt) : new Date().toISOString(),
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatusResult>({
    connected: true,
    projectId: FIREBASE_PROJECT_ID,
    databaseId: firebaseConfig.firestoreDatabaseId,
    storageBucket: firebaseConfig.storageBucket,
    message: `Connecting to Firestore (${FIREBASE_PROJECT_ID})...`,
  });

  const refreshConnectionStatus = useCallback(async () => {
    const status = await testConnection();
    setConnectionStatus(status);
    return status;
  }, []);

  useEffect(() => {
    void refreshConnectionStatus();

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        clearActiveSessionStorage();
        setInMemoryAuthToken(null);
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        const token = await fbUser.getIdToken();
        setInMemoryAuthToken(token);
        const resolved = await resolveAndSyncUser(fbUser);
        if (resolved.accountStatus === "disabled") {
          await signOut(auth);
          clearActiveSessionStorage();
          setInMemoryAuthToken(null);
          setUser(null);
          return;
        }
        setUser(resolved);
        if (resolved.emailVerified) {
          void startUserSessionInFirebase({
            user: resolved,
            portal:
              resolved.role === "admin" || resolved.role === "super_admin" ? "admin" : "farmer",
            authProvider: "email",
          });
          void touchActiveSessionHeartbeat(resolved.id);
        }
      } catch (err) {
        console.error("Auth sync error:", err);
        setUser(null);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [refreshConnectionStatus]);

  const login = useCallback(
    async (email: string, password: string, portal: "farmer" | "admin"): Promise<AuthUser> => {
      let cred;
      try {
        cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      } catch (err) {
        throw new Error(formatFirebaseAuthError(err, portal));
      }

      if (portal === "admin" && !cred.user.emailVerified) {
        await signOut(auth);
        setInMemoryAuthToken(null);
        setUser(null);
        throw new Error(
          "Please verify your email address before signing into the Administrator Console, or use Continue with Google."
        );
      }

      const token = await cred.user.getIdToken();
      setInMemoryAuthToken(token);
      const resolved = await resolveAndSyncUser(cred.user);

      if (resolved.accountStatus === "disabled") {
        await signOut(auth);
        clearActiveSessionStorage();
        setInMemoryAuthToken(null);
        setUser(null);
        throw new Error("This account has been disabled by an administrator.");
      }

      if (portal === "admin" && resolved.role !== "admin" && resolved.role !== "super_admin") {
        await signOut(auth);
        clearActiveSessionStorage();
        setInMemoryAuthToken(null);
        setUser(null);
        throw new Error(
          "Access denied. Ordinary farmer accounts cannot access the administrator console."
        );
      }

      if (resolved.emailVerified) {
        await startUserSessionInFirebase({
          user: resolved,
          portal,
          authProvider: "email",
        });
      }

      if (resolved.role === "admin" || resolved.role === "super_admin") {
        void logAdminActivityInFirebase(
          resolved.email,
          "admin.login",
          "session",
          resolved.id,
          "Administrator signed in via Firebase Auth"
        );
      }

      setUser(resolved);
      return resolved;
    },
    []
  );

  const loginWithGoogle = useCallback(async (portal: "farmer" | "admin"): Promise<AuthUser> => {
    let cred;
    try {
      cred = await signInWithPopup(auth, googleProvider);
    } catch (err) {
      throw new Error(formatFirebaseAuthError(err, portal));
    }

    const token = await cred.user.getIdToken();
    setInMemoryAuthToken(token);
    const resolved = await resolveAndSyncUser(cred.user);

    if (resolved.accountStatus === "disabled") {
      await signOut(auth);
      clearActiveSessionStorage();
      setInMemoryAuthToken(null);
      setUser(null);
      throw new Error("This account has been disabled by an administrator.");
    }

    if (portal === "admin" && resolved.role !== "admin" && resolved.role !== "super_admin") {
      await signOut(auth);
      clearActiveSessionStorage();
      setInMemoryAuthToken(null);
      setUser(null);
      throw new Error(
        "Access denied. Ordinary farmer accounts cannot access the administrator console."
      );
    }

    if (resolved.emailVerified) {
      await startUserSessionInFirebase({
        user: resolved,
        portal,
        authProvider: "google",
      });
    }

    if (resolved.role === "admin" || resolved.role === "super_admin") {
      void logAdminActivityInFirebase(
        resolved.email,
        "admin.login",
        "session",
        resolved.id,
        "Administrator signed in with Google"
      );
    }

    setUser(resolved);
    return resolved;
  }, []);

  const registerFarmer = useCallback(
    async (payload: RegisterFarmerPayload): Promise<AuthUser> => {
      let cred;
      try {
        cred = await createUserWithEmailAndPassword(auth, payload.email.trim(), payload.password);
      } catch (err) {
        throw new Error(formatFirebaseAuthError(err));
      }

      if (payload.fullName.trim()) {
        await updateProfile(cred.user, { displayName: payload.fullName.trim() });
      }
      savePendingFarmerProfile(cred.user.uid, payload);

      try {
        lastVerificationSentAtByUid.set(cred.user.uid, Date.now());
        await sendEmailVerification(cred.user);
      } catch {
        // non-blocking verification email attempt (handles auth/too-many-requests safely)
      }

      const token = await cred.user.getIdToken();
      setInMemoryAuthToken(token);
      const resolved = await resolveAndSyncUser(cred.user, payload);
      if (resolved.emailVerified) {
        await startUserSessionInFirebase({
          user: resolved,
          portal: "farmer",
          isNewRegistration: true,
          authProvider: "email",
        });
      }
      setUser(resolved);
      return resolved;
    },
    []
  );

  const updateFarmerProfile = useCallback(
    async (payload: FarmerProfileInput): Promise<AuthUser> => {
      const fbUser = auth.currentUser;
      if (!fbUser || !user) {
        throw new Error("Please sign in first.");
      }
      if (!fbUser.emailVerified) {
        throw new Error("Please verify your email address before saving profile changes.");
      }

      const synced = await syncFarmerProfileAndFarmInFirebase(
        fbUser.uid,
        fbUser.email || user.email,
        payload
      );

      const updatedUser: AuthUser = {
        ...user,
        fullName: synced.fullName,
        phone: synced.phone,
        state: synced.state,
        district: synced.district,
        taluk: synced.taluk,
        village: synced.village,
        pinCode: synced.pinCode,
        preferredLanguage: synced.preferredLanguage,
        farmSizeAcres: synced.totalFarmlandArea,
        soilType: synced.soilType,
        irrigationAvailability: synced.irrigationAvailability,
        mainCrops: synced.mainCrops,
        farmingType: synced.farmingType,
        farmerCategory: synced.farmerCategory,
        incomeBracket: synced.incomeBracket,
        agroClimaticZone: synced.agroClimaticZone,
        landOwnershipType: synced.landOwnershipType,
        rationCardCategory: synced.rationCardCategory,
        profileCompleted: true,
      };
      void logAuthActivityEventInFirebase({
        userId: updatedUser.id,
        userEmail: updatedUser.email,
        userName: updatedUser.fullName,
        userRole: updatedUser.role,
        state: updatedUser.state,
        district: updatedUser.district,
        eventType: "profile_updated",
        eventSource: "firebase_auth",
        success: true,
        safeMetadata: `Updated farm profile (${updatedUser.district}, ${updatedUser.state})`,
      });
      setUser(updatedUser);
      return updatedUser;
    },
    [user]
  );

  const createAdminAccount = useCallback(
    async (payload: {
      email: string;
      password: string;
      fullName: string;
      role: "admin" | "super_admin";
    }): Promise<void> => {
      const currentAdmin = user;
      if (!currentAdmin || currentAdmin.role !== "super_admin") {
        throw new Error("Only Super Administrators can create new administrator accounts.");
      }

      const secondaryApp = initializeApp(firebaseConfig, `admin-creator-${Date.now()}`);
      const secondaryAuth = getAuth(secondaryApp);
      try {
        const cred = await createUserWithEmailAndPassword(
          secondaryAuth,
          payload.email.trim(),
          payload.password
        );
        if (payload.fullName.trim()) {
          await updateProfile(cred.user, { displayName: payload.fullName.trim() });
        }
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // ignore email dispatch warning
        }

        const newUid = cred.user.uid;
        const email = payload.email.trim().toLowerCase();
        const fullName = sanitizeText(payload.fullName, 120) || "MARUTHAM Administrator";
        const permissions =
          payload.role === "super_admin"
            ? ["datasets:manage", "schemes:manage", "content:manage", "users:manage", "admins:manage"]
            : ["datasets:manage", "schemes:manage", "content:manage", "users:manage"];

        await setDoc(doc(db, "admins", newUid), {
          uid: newUid,
          email,
          fullName,
          role: payload.role,
          permissions,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        await setDoc(doc(db, "users", newUid), {
          uid: newUid,
          email,
          fullName,
          phone: "",
          district: "Bengaluru Rural",
          state: "Karnataka",
          primaryCrops: [],
          farmSizeAcres: 0,
          role: payload.role,
          permissions,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        await logAdminActivityInFirebase(
          currentAdmin.email,
          "admin.created",
          "user",
          newUid,
          `Created ${payload.role} account for ${email}`
        );
      } catch (err) {
        throw new Error(formatFirebaseAuthError(err));
      } finally {
        await signOut(secondaryAuth).catch(() => {});
        await deleteApp(secondaryApp).catch(() => {});
      }
    },
    [user]
  );

  const requestPasswordReset = useCallback(async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return {
        message: "Password reset email sent via Firebase Authentication. Please check your inbox.",
      };
    } catch (err) {
      throw new Error(formatFirebaseAuthError(err));
    }
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    const fbUser = auth.currentUser;
    if (!fbUser) throw new Error("Please sign in first.");
    if (fbUser.emailVerified) return;

    const lastSent = lastVerificationSentAtByUid.get(fbUser.uid) || 0;
    const elapsed = Date.now() - lastSent;
    if (elapsed < VERIFICATION_COOLDOWN_MS) {
      const waitSeconds = Math.ceil((VERIFICATION_COOLDOWN_MS - elapsed) / 1000);
      throw new Error(
        `A verification email was just sent. Please check your inbox (including Spam) or wait ${waitSeconds}s before resending.`
      );
    }

    try {
      lastVerificationSentAtByUid.set(fbUser.uid, Date.now());
      await sendEmailVerification(fbUser);
    } catch (err) {
      throw new Error(formatFirebaseAuthError(err));
    }
  }, []);

  const reloadCurrentUser = useCallback(async (): Promise<AuthUser | null> => {
    const fbUser = auth.currentUser;
    if (!fbUser) return null;
    await fbUser.reload();
    const freshToken = await fbUser.getIdToken(true);
    setInMemoryAuthToken(freshToken);
    const resolved = await resolveAndSyncUser(fbUser);
    setUser(resolved);
    return resolved;
  }, []);

  const logout = useCallback(async () => {
    await recordConfirmedLogoutInFirebase(user, "User signed out");
    await signOut(auth);
    clearActiveSessionStorage();
    setInMemoryAuthToken(null);
    setUser(null);
  }, [user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        connectionStatus,
        refreshConnectionStatus,
        login,
        loginWithGoogle,
        registerFarmer,
        updateFarmerProfile,
        createAdminAccount,
        requestPasswordReset,
        resendVerificationEmail,
        reloadCurrentUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
