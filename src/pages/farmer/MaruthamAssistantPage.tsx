import {
  AlertCircle,
  Bot,
  CalendarDays,
  CloudSun,
  Landmark,
  Loader2,
  Mic,
  MicOff,
  Send,
  Stethoscope,
  Tractor,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "../../components/PageHeader";
import { useAuth } from "../../context/AuthContext";
import { SUPPORTED_LANGUAGES } from "../../data/indiaLocations";
import { apiFetch } from "../../services/apiClient";
import {
  subscribeCrops,
  subscribeDatasets,
  subscribeSchemes,
} from "../../services/firestoreService";
import { subscribeFarmerCrops } from "../../services/personalizedFirestoreService";
import type {
  CropInfo,
  DatasetItem,
  FarmerCropRecord,
  FarmerScheme,
  PreferredLanguage,
} from "../../types/marutham";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
}

const EXACT_GREETING =
  "Welcome to MARUTHAM! 🌱 I'm your intelligent farming assistant. I can help you identify crop problems, discover government schemes, understand weather conditions, plan your crop calendar and manage your farm. First, tell me where your farm is located, or describe a farming problem you want to solve. How can I help you today?";

const STARTER_QUESTIONS = [
  "Best basal fertilizer dose per acre for Samba paddy?",
  "How to control whiteflies in tomato organically?",
  "Which government subsidies help install drip irrigation?",
  "How should I adjust irrigation before heavy monsoon rain?",
];

const SPEECH_LANG_MAP: Record<PreferredLanguage, string> = {
  English: "en-IN",
  Tamil: "ta-IN",
  Kannada: "kn-IN",
  Hindi: "hi-IN",
  Assamese: "as-IN",
  Telugu: "te-IN",
};

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

export function MaruthamAssistantPage() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: EXACT_GREETING,
    },
  ]);
  const [input, setInput] = useState("");
  const [language, setLanguage] = useState<PreferredLanguage>(
    user?.preferredLanguage || "English"
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [schemes, setSchemes] = useState<FarmerScheme[]>([]);
  const [crops, setCrops] = useState<CropInfo[]>([]);
  const [datasets, setDatasets] = useState<DatasetItem[]>([]);
  const [farmerCrops, setFarmerCrops] = useState<FarmerCropRecord[]>([]);

  // Voice STT / TTS controls
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState(false);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  const sttSupported = useMemo(() => {
    if (typeof window === "undefined") return false;
    const w = window as unknown as Record<string, unknown>;
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  }, []);

  const ttsSupported = useMemo(() => {
    if (typeof window === "undefined") return false;
    return "speechSynthesis" in window;
  }, []);

  useEffect(() => {
    if (user?.preferredLanguage) {
      setLanguage(user.preferredLanguage);
    }
  }, [user?.preferredLanguage]);

  useEffect(() => {
    const unsubs = [
      subscribeSchemes(setSchemes, () => {}, true),
      subscribeCrops(setCrops, () => {}),
      subscribeDatasets(setDatasets, () => {}),
    ];
    if (user?.id && user.emailVerified) {
      unsubs.push(subscribeFarmerCrops(user.id, setFarmerCrops));
    }
    return () => unsubs.forEach((u) => u());
  }, [user?.id, user?.emailVerified]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speakReply = (text: string) => {
    if (!voiceOutputEnabled || !ttsSupported) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = SPEECH_LANG_MAP[language] || "en-IN";
      utter.rate = 0.96;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore synthesis failure on restricted devices
    }
  };

  const toggleVoiceInput = () => {
    if (!sttSupported) {
      setError("Voice input is not available in this browser. Type your question below.");
      return;
    }
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    setError(null);
    const w = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const RecCtor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!RecCtor) return;

    const rec = new RecCtor();
    rec.lang = SPEECH_LANG_MAP[language] || "en-IN";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript.trim()) {
        setInput((prev) => (prev ? `${prev} ${transcript.trim()}` : transcript.trim()));
      }
    };
    rec.onerror = () => {
      setListening(false);
    };
    rec.onend = () => {
      setListening(false);
    };
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    setError(null);
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: "user", text: trimmed };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setLoading(true);

    try {
      const datasetSummary = datasets
        .slice(0, 4)
        .map((d) => `- ${d.name} [${d.targetModule}]: ${d.rowCount} rows (${d.description})`)
        .join("\n");

      const farmerProfileSummary = user
        ? [
            `Farmer Location: ${[user.village, user.taluk, user.district, user.state].filter(Boolean).join(", ") || "India"}`,
            `Agro-Climatic Zone: ${user.agroClimaticZone || "Regional"}`,
            `Farmland Area: ${user.farmSizeAcres || 0} acres (${user.landOwnershipType || "Owner"})`,
            `Soil Type: ${user.soilType || "Not specified"}`,
            `Irrigation: ${user.irrigationAvailability || "Not specified"}`,
            farmerCrops.length > 0
              ? `Active Farmer Plots: ${farmerCrops
                  .filter((c) => c.status === "active")
                  .map((c) => `${c.cropName} (${c.growthStage}, ${c.areaAcres} ac)`)
                  .join("; ")}`
              : user.mainCrops && user.mainCrops.length > 0
              ? `Main Crops: ${user.mainCrops.join(", ")}`
              : "",
          ]
            .filter(Boolean)
            .join("\n")
        : "";

      const contextSummary = [
        farmerProfileSummary ? `Farmer Profile Context:\n${farmerProfileSummary}` : "",
        schemes.length > 0
          ? `Active Schemes: ${schemes.slice(0, 14).map((s) => s.title).join(", ")}`
          : "",
        crops.length > 0 ? `Crop Library: ${crops.map((c) => c.cropName).join(", ")}` : "",
        datasetSummary ? `Admin Uploaded Datasets:\n${datasetSummary}` : "",
      ]
        .filter(Boolean)
        .join("\n\n");

      const res = await apiFetch<{ reply: string }>("/api/ai/assistant", {
        method: "POST",
        body: JSON.stringify({
          question: trimmed,
          language,
          history: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          contextSummary: contextSummary || undefined,
        }),
      });
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: "assistant", text: res.reply },
      ]);
      speakReply(res.reply);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reach Marutham AI Assistant.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <PageHeader
        title="Marutham AI Assistant"
        subtitle="Ask practical farming questions via text or regional voice in 6 Indian languages, personalized to your farm location, active crops, and official MARUTHAM datasets."
      />

      {/* Quick Module Shortcuts */}
      <div className="flex flex-wrap gap-2 mb-5">
        <Link
          to="/crop-doctor"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DCE8DC] bg-white hover:bg-[#EAF5EC] text-xs font-semibold text-[#14532D]"
        >
          <Stethoscope className="w-3.5 h-3.5 text-[#16A34A]" />
          <span>AI Crop Doctor</span>
        </Link>
        <Link
          to="/schemes"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DCE8DC] bg-white hover:bg-[#EAF5EC] text-xs font-semibold text-[#14532D]"
        >
          <Landmark className="w-3.5 h-3.5 text-[#16A34A]" />
          <span>Government Schemes</span>
        </Link>
        <Link
          to="/weather"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DCE8DC] bg-white hover:bg-[#EAF5EC] text-xs font-semibold text-[#14532D]"
        >
          <CloudSun className="w-3.5 h-3.5 text-[#16A34A]" />
          <span>Smart Weather</span>
        </Link>
        <Link
          to="/crop-calendar"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DCE8DC] bg-white hover:bg-[#EAF5EC] text-xs font-semibold text-[#14532D]"
        >
          <CalendarDays className="w-3.5 h-3.5 text-[#16A34A]" />
          <span>Crop Calendar</span>
        </Link>
        <Link
          to="/my-farm"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DCE8DC] bg-white hover:bg-[#EAF5EC] text-xs font-semibold text-[#14532D]"
        >
          <Tractor className="w-3.5 h-3.5 text-[#16A34A]" />
          <span>My Farm</span>
        </Link>
      </div>

      <div className="rounded-2xl border border-[#DCE8DC] bg-white overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#EEF4EE] bg-[#F7FAF7] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#14532D]">
            <Bot className="w-5 h-5 text-[#16A34A]" />
            <span>Agronomy &amp; Scheme Advisor</span>
            {user?.district && (
              <span className="text-xs font-normal text-[#4B5E50]">
                · Grounded in {user.district}, {user.state}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {ttsSupported && (
              <button
                type="button"
                onClick={() => {
                  const next = !voiceOutputEnabled;
                  setVoiceOutputEnabled(next);
                  if (!next) window.speechSynthesis.cancel();
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                  voiceOutputEnabled
                    ? "border-[#0f4c29] bg-[#EAF5EC] text-[#0f4c29]"
                    : "border-[#CBD8CB] bg-white text-[#4B5E50]"
                }`}
              >
                {voiceOutputEnabled ? (
                  <Volume2 className="w-3.5 h-3.5" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" />
                )}
                <span>{voiceOutputEnabled ? "Audio On" : "Audio Off"}</span>
              </button>
            )}

            <div className="flex items-center gap-1.5">
              <label htmlFor="assistant-lang" className="text-xs font-medium text-[#4B5E50]">
                Language:
              </label>
              <select
                id="assistant-lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value as PreferredLanguage)}
                className="px-3 py-1.5 rounded-lg border border-[#CBD8CB] bg-white text-xs font-medium text-[#0F1F14]"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.nativeLabel}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Starter questions */}
        <div className="px-5 py-3 border-b border-[#EEF4EE] flex flex-wrap gap-2">
          {STARTER_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => void sendQuestion(q)}
              className="text-xs font-medium px-3 py-1.5 rounded-lg border border-[#DCE8DC] bg-[#F7FAF7] hover:bg-[#EAF5EC] text-[#14532D] transition-colors text-left"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Messages */}
        <div className="p-5 space-y-4 max-h-[460px] overflow-y-auto">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === "user"
                    ? "bg-[#0f4c29] text-white"
                    : "bg-[#F4F9F4] text-[#0F1F14] border border-[#DCE8DC]"
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-sm text-[#4B5E50]">
              <Loader2 className="w-4 h-4 animate-spin text-[#16A34A]" />
              <span>Preparing field advice...</span>
            </div>
          )}
        </div>

        {error && (
          <div className="mx-5 mb-3 flex items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-sm text-[#991B1B]">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-4 border-t border-[#EEF4EE] flex gap-2">
          {sttSupported && (
            <button
              type="button"
              onClick={toggleVoiceInput}
              aria-label={listening ? "Stop voice input" : "Start voice input"}
              className={`px-3.5 py-3 rounded-xl border flex items-center justify-center min-h-[48px] transition-colors ${
                listening
                  ? "bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]"
                  : "bg-[#F7FAF7] border-[#CBD8CB] text-[#14532D] hover:bg-[#EAF5EC]"
              }`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
          )}
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              listening
                ? "Listening... speak clearly in your selected language"
                : "Type your farming question or farm location..."
            }
            className="flex-1 px-4 py-3 rounded-xl border border-[#CBD8CB] text-sm focus:outline-none focus:border-[#16A34A] min-h-[48px]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-5 py-3 rounded-xl bg-[#0f4c29] hover:bg-[#14532D] disabled:opacity-50 text-white font-semibold text-sm flex items-center gap-2 min-h-[48px] whitespace-nowrap"
          >
            <Send className="w-4 h-4" />
            <span>Ask</span>
          </button>
        </form>
      </div>

      <p className="mt-4 text-xs text-[#5E7263]">
        Agronomy Disclaimer: Guidance provides practical recommendations grounded in agricultural datasets and seasonal norms. Confirm regulated chemical dosages and critical outbreaks with your local Krishi Vigyan Kendra (KVK) or Agriculture Officer via{" "}
        <Link to="/expert-connect" className="font-semibold text-[#14532D] underline">
          Expert Connect
        </Link>
        .
      </p>
    </div>
  );
}
