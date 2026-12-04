import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Upload,
  UserCheck,
} from "lucide-react";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { DatasetIntegrationBanner } from "../../components/DatasetIntegrationBanner";
import { PageHeader } from "../../components/PageHeader";
import { useAuth } from "../../context/AuthContext";
import { SUPPORTED_LANGUAGES } from "../../data/indiaLocations";
import {
  saveCropDiagnosisToQueue,
  subscribeFarmerCropDiagnoses,
} from "../../services/adminRealtimeService";
import { apiFetch } from "../../services/apiClient";
import { subscribeDatasets } from "../../services/firestoreService";
import type { CropDiagnosisReview, DatasetItem } from "../../types/marutham";

interface DiagnosisResult {
  identifiedCrop: string;
  diagnosisTitle: string;
  pathogenCategory: string;
  severityLevel: string;
  confidenceScore?: number;
  symptomsObserved: string[];
  organicTreatment: string[];
  chemicalTreatment: string[];
  preventionChecklist: string[];
  whenToCallExpert: string;
}

interface CropDoctorStatusPayload {
  available: boolean;
  model: string;
  supportedMimeTypes: string[];
  maxFileSizeMb: number;
  supportedCropExamples: string[];
  calibrationNote: string;
}

const ALLOWED_IMAGE_MIME_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export function CropDoctorPage() {
  const { user } = useAuth();
  const [cropName, setCropName] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [language, setLanguage] = useState<string>(user?.preferredLanguage || "English");
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [imageBase64, setImageBase64] = useState<string>("");
  const [mimeType, setMimeType] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [queueNotice, setQueueNotice] = useState<string | null>(null);
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [groundedNames, setGroundedNames] = useState<string[]>([]);
  const [liveDatasets, setLiveDatasets] = useState<DatasetItem[]>([]);
  const [recentScans, setRecentScans] = useState<CropDiagnosisReview[]>([]);
  const [doctorStatus, setDoctorStatus] = useState<CropDoctorStatusPayload | null>(null);

  useEffect(() => {
    const unsub = subscribeDatasets(setLiveDatasets, () => {}, "AI Crop Doctor");
    return () => unsub();
  }, []);

  useEffect(() => {
    let active = true;
    void apiFetch<CropDoctorStatusPayload>("/api/crop-doctor/status")
      .then((res) => {
        if (active) setDoctorStatus(res);
      })
      .catch(() => {
        // fallback silently; endpoint still validated on submit
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!user?.id || !user.emailVerified) {
      setRecentScans([]);
      return;
    }
    const unsub = subscribeFarmerCropDiagnoses(user.id, setRecentScans, () => {});
    return () => unsub();
  }, [user?.id, user?.emailVerified]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type.toLowerCase())) {
      setError("Unsupported image format. Please choose a JPG, PNG, or WEBP photo.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError("Image file is larger than 10 MB. Please capture or upload a smaller photo.");
      return;
    }
    setError(null);
    setMimeType(file.type);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      setPreviewUrl(dataUrl);
      const base64Part = dataUrl.split(",")[1] || "";
      setImageBase64(base64Part);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setQueueNotice(null);
    if (!imageBase64 && !symptoms.trim()) {
      setError("Please upload a clear crop leaf photo or describe the visible symptoms.");
      return;
    }

    setLoading(true);
    try {
      const datasetContext = liveDatasets
        .slice(0, 3)
        .map(
          (d) =>
            `Dataset "${d.name}" (${d.rowCount} records, columns: ${d.schemaColumns.join(", ")}): ${JSON.stringify(
              d.previewRows.slice(0, 3)
            )}`
        )
        .join("\n");

      const res = await apiFetch<{
        diagnosis: DiagnosisResult;
        groundedDatasets: Array<{ id: string; name: string }>;
      }>("/api/ai/crop-doctor", {
        method: "POST",
        body: JSON.stringify({
          imageBase64: imageBase64 || undefined,
          mimeType: mimeType || undefined,
          cropName: cropName.trim() || undefined,
          symptoms: symptoms.trim() || undefined,
          language,
          datasetContext: datasetContext || undefined,
          groundedDatasetMeta: liveDatasets.slice(0, 5).map((d) => ({
            id: d.id,
            name: d.name,
            rowCount: d.rowCount,
            updatedAt: d.updatedAt,
          })),
        }),
      });
      setResult(res.diagnosis);
      const names =
        res.groundedDatasets.length > 0
          ? res.groundedDatasets.map((d) => d.name)
          : liveDatasets.map((d) => d.name);
      setGroundedNames(names);

      if (user?.id && user.emailVerified) {
        const locationLabel = [user.district, user.state].filter(Boolean).join(", ");
        await saveCropDiagnosisToQueue({
          farmerName: user.fullName || user.email,
          farmerLocation: locationLabel || "India",
          cropName: cropName.trim() || res.diagnosis.identifiedCrop,
          symptoms: symptoms.trim(),
          imageDataUrl: previewUrl,
          diagnosis: res.diagnosis,
        });
        setQueueNotice("Diagnosis synced to MARUTHAM Agronomist Review Queue.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not analyze crop image.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <PageHeader
        title="AI Crop Doctor"
        subtitle="Upload a clear photo of an affected leaf, stem, or fruit—or describe symptoms—to receive disease identification, confidence score, organic/chemical options, and agronomist review."
      />

      {doctorStatus && (
        <div className="mb-6 rounded-2xl border border-[#DCE8DC] bg-[#F4F9F4] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#334438]">
          <div>
            <p className="font-semibold text-[#14532D]">
              Diagnostic Engine: {doctorStatus.available ? "Ready" : "Unavailable"} · Max {doctorStatus.maxFileSizeMb} MB (JPG, PNG, WEBP)
            </p>
            <p className="mt-0.5">{doctorStatus.calibrationNote}</p>
          </div>
          <Link
            to="/expert-connect"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#CBD8CB] bg-white hover:bg-[#EFF7F0] text-[#0f4c29] font-semibold shrink-0"
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Ask Human Agronomist</span>
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-2xl border border-[#DCE8DC] bg-white p-6 space-y-5 h-fit"
        >
          <div>
            <label className="block text-sm font-semibold text-[#0F1F14] mb-2">
              1. Upload Leaf or Plant Photo
            </label>
            <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#B7D1B7] bg-[#F7FAF7] hover:bg-[#EFF7F0] p-5 cursor-pointer transition-colors text-center min-h-[150px]">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Uploaded crop leaf preview"
                  className="max-h-44 rounded-lg object-contain"
                />
              ) : (
                <>
                  <Camera className="w-8 h-8 text-[#16A34A] mb-2" />
                  <span className="text-sm font-medium text-[#14532D]">
                    Tap to choose or capture photo
                  </span>
                  <span className="text-xs text-[#4B5E50] mt-1">
                    JPG, PNG, or WEBP up to 10 MB in clear daylight
                  </span>
                </>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          </div>

          <div>
            <label htmlFor="crop-name" className="block text-sm font-semibold text-[#0F1F14] mb-1.5">
              2. Crop Name (recommended for accuracy)
            </label>
            <input
              id="crop-name"
              type="text"
              value={cropName}
              onChange={(e) => setCropName(e.target.value)}
              placeholder="e.g., Paddy, Tomato, Groundnut, Cotton"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm focus:outline-none focus:border-[#16A34A] min-h-[44px]"
            />
          </div>

          <div>
            <label htmlFor="symptoms" className="block text-sm font-semibold text-[#0F1F14] mb-1.5">
              3. Describe Symptoms
            </label>
            <textarea
              id="symptoms"
              rows={3}
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              placeholder="e.g., Brown concentric spots on lower leaves, curling tips, sticky insects under leaf..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm focus:outline-none focus:border-[#16A34A]"
            />
          </div>

          <div>
            <label htmlFor="doctor-lang" className="block text-sm font-semibold text-[#0F1F14] mb-1.5">
              Response Language
            </label>
            <select
              id="doctor-lang"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD8CB] text-sm bg-white focus:outline-none focus:border-[#16A34A] min-h-[44px]"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.nativeLabel}
                </option>
              ))}
            </select>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-sm text-[#991B1B]">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {queueNotice && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-xs font-medium text-[#166534]">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{queueNotice}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-5 rounded-xl bg-[#0f4c29] hover:bg-[#14532D] disabled:opacity-60 text-white font-semibold text-base flex items-center justify-center gap-2 transition-colors min-h-[48px]"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Analyzing Leaf Health...</span>
              </>
            ) : (
              <>
                <Upload className="w-5 h-5" />
                <span>Diagnose Crop Issue</span>
              </>
            )}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-6">
          {!result && !loading && (
            <div className="rounded-2xl border border-[#DCE8DC] bg-white p-6 sm:p-8">
              <img
                src="/src/assets/images/crop_doctor_leaf_1796187733257.jpg"
                alt="Farmer inspecting crop leaves"
                referrerPolicy="no-referrer"
                className="w-full h-56 object-cover rounded-xl mb-5"
              />
              <h2 className="font-display text-xl font-semibold text-[#14532D]">
                How to capture a reliable diagnostic photo
              </h2>
              <ul className="mt-3 space-y-2 text-sm text-[#4B5E50] list-disc pl-5">
                <li>Hold the camera steady in bright daylight without harsh shadows.</li>
                <li>Focus on one affected leaf or stem showing clear lesions, spots, or pests.</li>
                <li>Enter the crop name and recent sprays/rainfall for calibrated results.</li>
                {doctorStatus && (
                  <li>
                    Supported reference crops include: {doctorStatus.supportedCropExamples.join(", ")}.
                  </li>
                )}
              </ul>
            </div>
          )}

          {result && (
            <div className="rounded-2xl border border-[#DCE8DC] bg-white p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#EEF4EE]">
                <div>
                  <p className="text-xs font-medium text-[#166534]">
                    {result.identifiedCrop} · {result.pathogenCategory} · Severity: {result.severityLevel}
                    {typeof result.confidenceScore === "number" ? (
                      <span className="font-mono tabular-nums"> · Confidence: {result.confidenceScore}%</span>
                    ) : null}
                  </p>
                  <h2 className="font-display text-2xl font-bold text-[#0F1F14] mt-1">
                    {result.diagnosisTitle}
                  </h2>
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#166534]">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Diagnosis Ready</span>
                </div>
              </div>

              {typeof result.confidenceScore === "number" && result.confidenceScore < 65 && (
                <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-3.5 text-xs text-[#92400E] flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Confidence is moderate ({result.confidenceScore}%). Please verify with an agronomist before applying chemical sprays.
                  </span>
                  <Link to="/expert-connect" className="font-bold underline text-[#78350F]">
                    Consult Expert Connect →
                  </Link>
                </div>
              )}

              {groundedNames.length > 0 && (
                <p className="text-xs text-[#4B5E50]">
                  Reference datasets consulted: {groundedNames.join(", ")}
                </p>
              )}

              <div>
                <h3 className="text-sm font-semibold text-[#14532D] mb-2">Observed Symptoms</h3>
                <ul className="list-disc pl-5 space-y-1 text-sm text-[#334438]">
                  {result.symptomsObserved.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div className="rounded-xl bg-[#F4F9F4] p-4 border border-[#DCE8DC]">
                  <h3 className="text-sm font-semibold text-[#14532D] mb-2">Organic Treatment</h3>
                  <ul className="list-disc pl-4 space-y-1.5 text-sm text-[#334438]">
                    {result.organicTreatment.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl bg-[#F8FAFC] p-4 border border-[#E2E8F0]">
                  <h3 className="text-sm font-semibold text-[#0F1F14] mb-2">Chemical Option</h3>
                  <ul className="list-disc pl-4 space-y-1.5 text-sm text-[#334438]">
                    {result.chemicalTreatment.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#14532D] mb-2">Prevention Checklist</h3>
                <ul className="list-disc pl-5 space-y-1 text-sm text-[#334438]">
                  {result.preventionChecklist.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </div>

              <div className="pt-3 border-t border-[#EEF4EE] text-sm text-[#4B5E50] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-[#0F1F14]">When to contact an agronomist: </span>
                  {result.whenToCallExpert}
                </div>
                <Link
                  to="/expert-connect"
                  className="text-xs font-semibold text-[#0f4c29] hover:underline shrink-0"
                >
                  Open Expert Connect →
                </Link>
              </div>
            </div>
          )}

          {recentScans.length > 0 && (
            <div className="rounded-2xl border border-[#DCE8DC] bg-white p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[#14532D]">
                  Agronomist Verification Status ({recentScans.length})
                </h3>
                <span className="text-xs text-[#5E7263]">Synced in real time</span>
              </div>
              <div className="divide-y divide-[#EEF4EE]">
                {recentScans.slice(0, 5).map((scan) => (
                  <div
                    key={scan.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-[#0F1F14]">
                        {scan.agronomistOverrideTitle || scan.diagnosisTitle}
                      </p>
                      <p className="text-xs text-[#5E7263]">
                        {scan.identifiedCrop} · AI Confidence{" "}
                        <span className="font-mono tabular-nums">{scan.confidenceScore}%</span>
                        {scan.agronomistNotes ? ` · Note: ${scan.agronomistNotes}` : ""}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold px-2.5 py-1 rounded-md border w-fit ${
                        scan.reviewStatus === "overridden"
                          ? "bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]"
                          : scan.reviewStatus === "approved"
                          ? "bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]"
                          : "bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]"
                      }`}
                    >
                      {scan.reviewStatus === "overridden"
                        ? "Agronomist Updated"
                        : scan.reviewStatus === "approved"
                        ? "Verified"
                        : "Queued for Review"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <DatasetIntegrationBanner moduleName="AI Crop Doctor" />
    </div>
  );
}
