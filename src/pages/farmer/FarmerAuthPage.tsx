import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe2,
  LogOut,
  MailCheck,
  MapPin,
  Sprout,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "../../components/PageHeader";
import { useAuth } from "../../context/AuthContext";
import {
  FARMER_CATEGORY_OPTIONS,
  FARMING_TYPE_OPTIONS,
  getDistrictsForState,
  INCOME_BRACKET_OPTIONS,
  INDIAN_SOIL_TYPES,
  INDIAN_STATES,
  IRRIGATION_AVAILABILITY_OPTIONS,
  SUPPORTED_LANGUAGES,
} from "../../data/indiaLocations";
import type {
  LandOwnershipType,
  PreferredLanguage,
  RationCardCategory,
} from "../../types/marutham";

const LAND_OWNERSHIP_OPTIONS: LandOwnershipType[] = ["Owner", "Tenant", "Sharecropper", "Joint"];
const RATION_CARD_OPTIONS: RationCardCategory[] = [
  "Prefer not to say",
  "None",
  "APL",
  "BPL",
  "Antyodaya",
];

const QUICK_CROP_CHOICES = [
  "Paddy (Rice)",
  "Ragi (Finger Millet)",
  "Maize",
  "Sugarcane",
  "Arecanut",
  "Coffee",
  "Tea",
  "Mustard",
  "Jute",
  "Pulses",
  "Groundnut",
  "Turmeric",
  "Tomato",
  "Cotton",
];

export function FarmerAuthPage() {
  const {
    user,
    login,
    loginWithGoogle,
    registerFarmer,
    updateFarmerProfile,
    requestPasswordReset,
    resendVerificationEmail,
    reloadCurrentUser,
    logout,
  } = useAuth();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [form, setForm] = useState({
    email: "",
    password: "",
    fullName: "",
    phone: "",
    state: "Karnataka",
    district: "Mandya",
    taluk: "",
    village: "",
    pinCode: "",
    preferredLanguage: "English" as PreferredLanguage,
    farmSizeAcres: "2.5",
    soilType: INDIAN_SOIL_TYPES[1],
    irrigationAvailability: IRRIGATION_AVAILABILITY_OPTIONS[1],
    mainCrops: ["Paddy (Rice)", "Ragi (Finger Millet)"] as string[],
    customCrop: "",
    farmingType: FARMING_TYPE_OPTIONS[0],
    farmerCategory: FARMER_CATEGORY_OPTIONS[1],
    incomeBracket: INCOME_BRACKET_OPTIONS[0],
    landOwnershipType: "Owner" as LandOwnershipType,
    rationCardCategory: "Prefer not to say" as RationCardCategory,
  });

  // Profile completion / editing state when user is already signed in
  const [profileForm, setProfileForm] = useState({
    fullName: "",
    phone: "",
    state: "Karnataka",
    district: "Mandya",
    taluk: "",
    village: "",
    pinCode: "",
    preferredLanguage: "English" as PreferredLanguage,
    totalFarmlandArea: "2.5",
    soilType: INDIAN_SOIL_TYPES[0],
    irrigationAvailability: IRRIGATION_AVAILABILITY_OPTIONS[0],
    mainCrops: [] as string[],
    customCrop: "",
    farmingType: FARMING_TYPE_OPTIONS[0],
    farmerCategory: FARMER_CATEGORY_OPTIONS[1],
    incomeBracket: INCOME_BRACKET_OPTIONS[0],
    landOwnershipType: "Owner" as LandOwnershipType,
    rationCardCategory: "Prefer not to say" as RationCardCategory,
  });

  useEffect(() => {
    if (!user) return;
    const defaultState = user.state && INDIAN_STATES.includes(user.state) ? user.state : "Karnataka";
    const districts = getDistrictsForState(defaultState);
    const defaultDistrict =
      user.district && districts.some((d) => d.name === user.district)
        ? user.district
        : districts[0]?.name || "";

    setProfileForm({
      fullName: user.fullName || "",
      phone: user.phone || "",
      state: defaultState,
      district: defaultDistrict,
      taluk: user.taluk || "",
      village: user.village || "",
      pinCode: user.pinCode || "",
      preferredLanguage: user.preferredLanguage || "English",
      totalFarmlandArea: String(user.farmSizeAcres || 2),
      soilType: user.soilType || INDIAN_SOIL_TYPES[0],
      irrigationAvailability: user.irrigationAvailability || IRRIGATION_AVAILABILITY_OPTIONS[0],
      mainCrops: user.mainCrops || [],
      customCrop: "",
      farmingType: user.farmingType || FARMING_TYPE_OPTIONS[0],
      farmerCategory: user.farmerCategory || FARMER_CATEGORY_OPTIONS[1],
      incomeBracket: user.incomeBracket || INCOME_BRACKET_OPTIONS[0],
      landOwnershipType: user.landOwnershipType || "Owner",
      rationCardCategory: user.rationCardCategory || "Prefer not to say",
    });
  }, [user]);

  const toggleCrop = (
    crop: string,
    selected: string[],
    setter: (next: string[]) => void
  ) => {
    if (selected.includes(crop)) {
      setter(selected.filter((c) => c !== crop));
    } else {
      setter([...selected, crop].slice(0, 12));
    }
  };

  const handleStateChange = (newState: string, isProfile: boolean) => {
    const districts = getDistrictsForState(newState);
    const firstDistrict = districts[0]?.name || "";
    if (isProfile) {
      setProfileForm((prev) => ({ ...prev, state: newState, district: firstDistrict }));
    } else {
      setForm((prev) => ({ ...prev, state: newState, district: firstDistrict }));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      if (mode === "login") {
        const logged = await login(form.email, form.password, "farmer");
        setNotice(
          logged.emailVerified
            ? `Welcome back, ${logged.fullName}. Personalized state & district tools are ready.`
            : "Signed in. Please verify your email address from the inbox link to save farm records."
        );
      } else {
        const cropsFinal = form.customCrop.trim()
          ? Array.from(new Set([...form.mainCrops, form.customCrop.trim()]))
          : form.mainCrops;
        const created = await registerFarmer({
          email: form.email,
          password: form.password,
          fullName: form.fullName,
          phone: form.phone,
          state: form.state,
          district: form.district,
          taluk: form.taluk,
          village: form.village,
          pinCode: form.pinCode,
          preferredLanguage: form.preferredLanguage,
          farmSizeAcres: Number(form.farmSizeAcres) || 1,
          soilType: form.soilType,
          irrigationAvailability: form.irrigationAvailability,
          mainCrops: cropsFinal,
          farmingType: form.farmingType,
          farmerCategory: form.farmerCategory,
          incomeBracket: form.incomeBracket,
          landOwnershipType: form.landOwnershipType,
          rationCardCategory: form.rationCardCategory,
        });
        setNotice(
          created.emailVerified
            ? "Farmer profile registered and personalized for your district."
            : "Account created! Click the verification link sent to your email, then tap Refresh Verification to activate your farm profile."
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfileUpdate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const cropsFinal = profileForm.customCrop.trim()
        ? Array.from(new Set([...profileForm.mainCrops, profileForm.customCrop.trim()]))
        : profileForm.mainCrops;
      await updateFarmerProfile({
        fullName: profileForm.fullName,
        phone: profileForm.phone,
        state: profileForm.state,
        district: profileForm.district,
        taluk: profileForm.taluk,
        village: profileForm.village,
        pinCode: profileForm.pinCode,
        preferredLanguage: profileForm.preferredLanguage,
        totalFarmlandArea: Number(profileForm.totalFarmlandArea) || 0,
        soilType: profileForm.soilType,
        irrigationAvailability: profileForm.irrigationAvailability,
        mainCrops: cropsFinal,
        farmingType: profileForm.farmingType,
        farmerCategory: profileForm.farmerCategory,
        incomeBracket: profileForm.incomeBracket,
        landOwnershipType: profileForm.landOwnershipType,
        rationCardCategory: profileForm.rationCardCategory,
      });
      setProfileForm((prev) => ({ ...prev, customCrop: "", mainCrops: cropsFinal }));
      setNotice(
        `Farm profile updated for ${profileForm.district}, ${profileForm.state}. Recommendations, weather, schemes, and prices are now personalized.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save profile.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleFarmer = async () => {
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const logged = await loginWithGoogle("farmer");
      setNotice(
        logged.profileCompleted
          ? `Signed in with Google as ${logged.fullName}.`
          : "Signed in with Google! Complete your State, District, and Farm details below to unlock personalized crop & scheme guidance."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!form.email.trim()) {
      setError("Enter your email address above first to receive a password reset link.");
      return;
    }
    setError(null);
    setNotice(null);
    try {
      const res = await requestPasswordReset(form.email);
      setNotice(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send password reset email.");
    }
  };

  const regDistricts = getDistrictsForState(form.state);
  const profDistricts = getDistrictsForState(profileForm.state);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <PageHeader
        title="Farmer Registration & Profile"
        subtitle="Set your state, district, farmland, soil, irrigation, and preferred language so MARUTHAM tailors crops, weather, schemes, and mandi intelligence for your farm."
      />

      {user ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#DCE8DC] bg-white p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-[#EAF5EC] flex items-center justify-center text-[#14532D]">
                  <Sprout className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="font-display text-xl font-bold text-[#0F1F14]">{user.fullName}</h2>
                  <p className="text-sm text-[#4B5E50]">
                    {user.email} · {user.district ? `${user.district}, ${user.state}` : "Location not set yet"}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  to="/"
                  className="px-4 py-2 rounded-xl bg-[#14532D] text-white text-xs font-semibold min-h-[40px] flex items-center"
                >
                  Personalized Home
                </Link>
                <Link
                  to="/my-farm"
                  className="px-4 py-2 rounded-xl border border-[#CBD8CB] text-[#14532D] text-xs font-semibold min-h-[40px] flex items-center"
                >
                  Open My Farm
                </Link>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#FECACA] text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2] min-h-[40px]"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>

            {user.emailVerified === false && (
              <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-4 space-y-2.5 text-sm text-[#92400E]">
                <p className="font-semibold flex items-center gap-2">
                  <MailCheck className="w-4 h-4 shrink-0" />
                  <span>Email verification pending</span>
                </p>
                <p className="text-xs leading-relaxed">
                  Verify your email address via the link sent to {user.email}, then tap Refresh Verification to sync your state-based farm profile.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setError(null);
                      setNotice(null);
                      void resendVerificationEmail()
                        .then(() =>
                          setNotice("Verification email re-sent. Please check your inbox and spam folder.")
                        )
                        .catch((err) =>
                          setError(
                            err instanceof Error ? err.message : "Could not resend verification email."
                          )
                        );
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#92400E] text-white text-xs font-semibold disabled:opacity-60"
                  >
                    Resend Verification Email
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setError(null);
                      setNotice(null);
                      void reloadCurrentUser()
                        .then((updated) => {
                          if (updated?.emailVerified) {
                            setNotice("Email verified! Your personalized farm profile is now active.");
                          } else {
                            setNotice(
                              "Email is not verified yet. Open the link in your inbox, then tap Refresh Verification again."
                            );
                          }
                        })
                        .catch((err) =>
                          setError(
                            err instanceof Error ? err.message : "Could not refresh verification status."
                          )
                        );
                    }}
                    className="px-3 py-1.5 rounded-lg border border-[#D97706] text-xs font-semibold disabled:opacity-60"
                  >
                    Refresh Verification
                  </button>
                </div>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-sm text-[#991B1B]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {notice && (
              <div className="flex items-center gap-2 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-sm text-[#166534]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{notice}</span>
              </div>
            )}
          </div>

          {user.emailVerified && (
            <form
              onSubmit={handleSaveProfileUpdate}
              className="rounded-2xl border border-[#DCE8DC] bg-white p-6 space-y-5"
            >
              <div className="flex items-center gap-2 text-[#14532D]">
                <MapPin className="w-5 h-5 text-[#16A34A]" />
                <h2 className="font-display text-lg font-bold">
                  {user.profileCompleted
                    ? "Update Personalized Farm & Location Profile"
                    : "Complete Your Farm Location & Crop Profile"}
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={profileForm.fullName}
                    onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Phone Number (optional)</label>
                  <input
                    type="tel"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    placeholder="10-digit mobile number"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">State *</label>
                  <select
                    value={profileForm.state}
                    onChange={(e) => handleStateChange(e.target.value, true)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm bg-white min-h-[44px]"
                  >
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">District *</label>
                  <select
                    value={profileForm.district}
                    onChange={(e) => setProfileForm({ ...profileForm, district: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm bg-white min-h-[44px]"
                  >
                    {profDistricts.map((d) => (
                      <option key={d.name} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Taluk / Block / Tehsil</label>
                  <input
                    type="text"
                    value={profileForm.taluk}
                    onChange={(e) => setProfileForm({ ...profileForm, taluk: e.target.value })}
                    placeholder="e.g., Maddur Taluk"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Village / Hobli / Panchayat</label>
                  <input
                    type="text"
                    value={profileForm.village}
                    onChange={(e) => setProfileForm({ ...profileForm, village: e.target.value })}
                    placeholder="e.g., Maddur"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">PIN Code</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={profileForm.pinCode}
                    onChange={(e) => setProfileForm({ ...profileForm, pinCode: e.target.value })}
                    placeholder="6-digit PIN"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm font-mono min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Preferred Language *</label>
                  <select
                    value={profileForm.preferredLanguage}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        preferredLanguage: e.target.value as PreferredLanguage,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm bg-white min-h-[44px]"
                  >
                    {SUPPORTED_LANGUAGES.map((l) => (
                      <option key={l.value} value={l.value}>
                        {l.nativeLabel}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Total Farmland Area (Acres) *</label>
                  <input
                    type="number"
                    step="0.25"
                    min="0.1"
                    required
                    value={profileForm.totalFarmlandArea}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, totalFarmlandArea: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm font-mono min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Soil Type (Optional)</label>
                  <select
                    value={profileForm.soilType}
                    onChange={(e) => setProfileForm({ ...profileForm, soilType: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm bg-white min-h-[44px]"
                  >
                    {INDIAN_SOIL_TYPES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Irrigation Availability *</label>
                  <select
                    value={profileForm.irrigationAvailability}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, irrigationAvailability: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm bg-white min-h-[44px]"
                  >
                    {IRRIGATION_AVAILABILITY_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Farming Type *</label>
                  <select
                    value={profileForm.farmingType}
                    onChange={(e) => setProfileForm({ ...profileForm, farmingType: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm bg-white min-h-[44px]"
                  >
                    {FARMING_TYPE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Farmer Category (for Schemes)</label>
                  <select
                    value={profileForm.farmerCategory}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, farmerCategory: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm bg-white min-h-[44px]"
                  >
                    {FARMER_CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Land Ownership Type</label>
                  <select
                    value={profileForm.landOwnershipType}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        landOwnershipType: e.target.value as LandOwnershipType,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm bg-white min-h-[44px]"
                  >
                    {LAND_OWNERSHIP_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Ration Card Category (Optional · No Aadhaar stored)
                  </label>
                  <select
                    value={profileForm.rationCardCategory}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        rationCardCategory: e.target.value as RationCardCategory,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm bg-white min-h-[44px]"
                  >
                    {RATION_CARD_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-2">
                  Main Crops Currently Cultivated (select all that apply)
                </label>
                <div className="flex flex-wrap gap-2">
                  {QUICK_CROP_CHOICES.map((crop) => {
                    const active = profileForm.mainCrops.includes(crop);
                    return (
                      <button
                        key={crop}
                        type="button"
                        onClick={() =>
                          toggleCrop(crop, profileForm.mainCrops, (next) =>
                            setProfileForm((p) => ({ ...p, mainCrops: next }))
                          )
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                          active
                            ? "bg-[#14532D] text-white border-[#14532D]"
                            : "bg-[#F7FAF7] text-[#334438] border-[#DCE8DC] hover:border-[#16A34A]"
                        }`}
                      >
                        {crop}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={profileForm.customCrop}
                  onChange={(e) => setProfileForm({ ...profileForm, customCrop: e.target.value })}
                  placeholder="Or type another crop (e.g., Black Pepper, Cardamom)"
                  className="mt-2.5 w-full px-3.5 py-2 rounded-xl border border-[#CBD8CB] text-xs min-h-[40px]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="px-6 py-3 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white font-semibold text-sm min-h-[46px]"
              >
                {loading ? "Saving Farm Profile..." : "Save & Personalize MARUTHAM"}
              </button>
            </form>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#DCE8DC] bg-white p-6 space-y-5">
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleGoogleFarmer()}
            className="w-full py-3 rounded-xl border border-[#CBD8CB] hover:bg-[#F7FAF7] text-[#0F1F14] font-semibold text-sm min-h-[48px] flex items-center justify-center gap-2.5 transition-colors"
          >
            <Globe2 className="w-4 h-4 text-[#16A34A]" />
            <span>Continue with Google (Instant Verified Sign-In)</span>
          </button>

          <div className="relative flex items-center">
            <div className="flex-grow border-t border-[#E6EFE6]" />
            <span className="shrink mx-3 text-xs text-[#5E7263]">or email & password</span>
            <div className="flex-grow border-t border-[#E6EFE6]" />
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F4F9F4]">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={`py-2.5 rounded-lg text-sm font-semibold ${
                mode === "login" ? "bg-white text-[#14532D] shadow-sm" : "text-[#4B5E50]"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode("register")}
              className={`py-2.5 rounded-lg text-sm font-semibold ${
                mode === "register" ? "bg-white text-[#14532D] shadow-sm" : "text-[#4B5E50]"
              }`}
            >
              Intelligent Registration
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <div className="space-y-4 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      placeholder="Farmer Full Name"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm min-h-[44px]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Preferred Language *</label>
                    <select
                      value={form.preferredLanguage}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          preferredLanguage: e.target.value as PreferredLanguage,
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm bg-white min-h-[44px]"
                    >
                      {SUPPORTED_LANGUAGES.map((l) => (
                        <option key={l.value} value={l.value}>
                          {l.nativeLabel}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">State *</label>
                    <select
                      value={form.state}
                      onChange={(e) => handleStateChange(e.target.value, false)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm bg-white min-h-[44px]"
                    >
                      {INDIAN_STATES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">District *</label>
                    <select
                      value={form.district}
                      onChange={(e) => setForm({ ...form, district: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm bg-white min-h-[44px]"
                    >
                      {regDistricts.map((d) => (
                        <option key={d.name} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Taluk / Block / Tehsil</label>
                    <input
                      type="text"
                      value={form.taluk}
                      onChange={(e) => setForm({ ...form, taluk: e.target.value })}
                      placeholder="Taluk / Block"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm min-h-[44px]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Village *</label>
                    <input
                      type="text"
                      required
                      value={form.village}
                      onChange={(e) => setForm({ ...form, village: e.target.value })}
                      placeholder="Village / Town"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm min-h-[44px]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">PIN Code *</label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={form.pinCode}
                      onChange={(e) => setForm({ ...form, pinCode: e.target.value })}
                      placeholder="6-digit PIN"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm font-mono min-h-[44px]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Total Farmland Area (Acres) *</label>
                    <input
                      type="number"
                      step="0.25"
                      min="0.1"
                      required
                      value={form.farmSizeAcres}
                      onChange={(e) => setForm({ ...form, farmSizeAcres: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm font-mono min-h-[44px]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Soil Type (Optional)</label>
                    <select
                      value={form.soilType}
                      onChange={(e) => setForm({ ...form, soilType: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm bg-white min-h-[44px]"
                    >
                      {INDIAN_SOIL_TYPES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Irrigation Availability *</label>
                    <select
                      value={form.irrigationAvailability}
                      onChange={(e) =>
                        setForm({ ...form, irrigationAvailability: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm bg-white min-h-[44px]"
                    >
                      {IRRIGATION_AVAILABILITY_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Farming Type *</label>
                    <select
                      value={form.farmingType}
                      onChange={(e) => setForm({ ...form, farmingType: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm bg-white min-h-[44px]"
                    >
                      {FARMING_TYPE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Farmer Category</label>
                    <select
                      value={form.farmerCategory}
                      onChange={(e) => setForm({ ...form, farmerCategory: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm bg-white min-h-[44px]"
                    >
                      {FARMER_CATEGORY_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Annual Income Range (Optional)</label>
                    <select
                      value={form.incomeBracket}
                      onChange={(e) => setForm({ ...form, incomeBracket: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm bg-white min-h-[44px]"
                    >
                      {INCOME_BRACKET_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Land Ownership Type</label>
                    <select
                      value={form.landOwnershipType}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          landOwnershipType: e.target.value as LandOwnershipType,
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm bg-white min-h-[44px]"
                    >
                      {LAND_OWNERSHIP_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Ration Card Category (Optional)</label>
                    <select
                      value={form.rationCardCategory}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          rationCardCategory: e.target.value as RationCardCategory,
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm bg-white min-h-[44px]"
                    >
                      {RATION_CARD_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-2">
                    Main Crops Currently Cultivated
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_CROP_CHOICES.map((crop) => {
                      const active = form.mainCrops.includes(crop);
                      return (
                        <button
                          key={crop}
                          type="button"
                          onClick={() =>
                            toggleCrop(crop, form.mainCrops, (next) =>
                              setForm((f) => ({ ...f, mainCrops: next }))
                            )
                          }
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                            active
                              ? "bg-[#14532D] text-white border-[#14532D]"
                              : "bg-[#F7FAF7] text-[#334438] border-[#DCE8DC]"
                          }`}
                        >
                          {crop}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    type="text"
                    value={form.customCrop}
                    onChange={(e) => setForm({ ...form, customCrop: e.target.value })}
                    placeholder="Additional crop name (optional)"
                    className="mt-2 w-full px-3.5 py-2 rounded-xl border border-[#CBD8CB] text-xs min-h-[40px]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold mb-1">Email Address *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm min-h-[44px]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold">Password *</label>
                {mode === "login" && (
                  <button
                    type="button"
                    onClick={() => void handleForgotPassword()}
                    className="text-xs font-medium text-[#166534] hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  required
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full px-3.5 py-2.5 pr-11 rounded-xl border border-[#CBD8CB] text-sm min-h-[44px]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  aria-label={showPass ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-[#5E7263]"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-sm text-[#991B1B]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {notice && (
              <div className="flex items-center gap-2 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-sm text-[#166534]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{notice}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white font-semibold text-sm min-h-[48px]"
            >
              {loading
                ? "Please wait..."
                : mode === "login"
                ? "Sign In as Farmer"
                : "Create Personalized Farmer Account"}
            </button>
          </form>

          <p className="text-xs text-[#5E7263] pt-2 border-t border-[#EEF4EE]">
            Are you a platform administrator?{" "}
            <Link to="/console/login" className="text-[#14532D] font-semibold hover:underline">
              Go to Administrator Login
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}
