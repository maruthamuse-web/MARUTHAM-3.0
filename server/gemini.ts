import { GoogleGenAI, Type } from "@google/genai";

let cachedAi: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    throw new Error("GEMINI_API_KEY is not configured in Settings > Secrets.");
  }
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey: apiKey.trim(),
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return cachedAi;
}

export interface CropDoctorInput {
  imageBase64?: string;
  mimeType?: string;
  cropName?: string;
  symptoms?: string;
  language?: string;
  datasetContext?: string;
}

export async function analyzeCropHealth(input: CropDoctorInput) {
  const ai = getAiClient();
  const lang = input.language || "English";

  const promptText = [
    `You are MARUTHAM AI Crop Doctor, a practical agricultural plant pathologist assisting Indian farmers.`,
    `Respond in ${lang} using clear, plain, farmer-friendly language.`,
    input.cropName ? `Reported Crop: ${input.cropName}` : "Crop: Identify from image or context if visible.",
    input.symptoms ? `Farmer Observed Symptoms: ${input.symptoms}` : "",
    input.datasetContext
      ? `Relevant Verified Agricultural Dataset Context from Admin Catalog:\n${input.datasetContext}`
      : "",
    `Provide an accurate, cautious plant health diagnosis. If no image is provided or the image is unclear, clearly state that visual confirmation is limited and base advice on the reported symptoms.`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];
  if (input.imageBase64 && input.mimeType) {
    parts.push({
      inlineData: {
        mimeType: input.mimeType,
        data: input.imageBase64,
      },
    });
  }
  parts.push({ text: promptText });

  const response = await ai.models.generateContent({
    model: "gemini-4-hydrogen",
    contents: { parts },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          identifiedCrop: { type: Type.STRING },
          diagnosisTitle: { type: Type.STRING },
          pathogenCategory: { type: Type.STRING },
          severityLevel: { type: Type.STRING },
          confidenceScore: {
            type: Type.INTEGER,
            description: "Calibrated percentage confidence between 0 and 100 based on visual and symptom clarity",
          },
          symptomsObserved: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          organicTreatment: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          chemicalTreatment: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          preventionChecklist: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          whenToCallExpert: { type: Type.STRING },
        },
        required: [
          "identifiedCrop",
          "diagnosisTitle",
          "pathogenCategory",
          "severityLevel",
          "confidenceScore",
          "symptomsObserved",
          "organicTreatment",
          "chemicalTreatment",
          "preventionChecklist",
          "whenToCallExpert",
        ],
      },
    },
  });

  const text = (response.text || "{}").trim();
  return JSON.parse(text);
}

export interface AssistantMessageInput {
  question: string;
  history?: Array<{ role: "user" | "assistant"; text: string }>;
  language?: string;
  contextSummary?: string;
}

export async function askMaruthamAssistant(input: AssistantMessageInput) {
  const ai = getAiClient();
  const lang = input.language || "English";

  const systemInstruction = [
    `You are Marutham AI Assistant, a friendly, practical farming advisor for Indian farmers.`,
    `Always answer in ${lang} with clear bullet points, exact measurements (kg/acre, ml/litre, days after sowing), and actionable next steps.`,
    `Never fabricate statistics or claim that uploaded datasets have automatically retrained ML weights.`,
    input.contextSummary
      ? `Current Platform Knowledge & Admin-Uploaded Dataset Context:\n${input.contextSummary}`
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  const historyLines = (input.history || [])
    .slice(-6)
    .map((m) => `${m.role === "user" ? "Farmer" : "Marutham Assistant"}: ${m.text}`)
    .join("\n");

  const prompt = historyLines
    ? `${historyLines}\nFarmer: ${input.question}`
    : input.question;

  const response = await ai.models.generateContent({
    model: "gemini-4-hydrogen",
    contents: prompt,
    config: {
      systemInstruction,
    },
  });

  return response.text || "I could not generate an answer right now. Please try rephrasing your question.";
}

export interface SoilAdvisoryInput {
  crop: string;
  soilType: string;
  ph: number;
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  organicCarbon: number;
  datasetContext?: string;
}

export async function analyzeSoilWithAi(input: SoilAdvisoryInput) {
  const ai = getAiClient();

  const prompt = [
    `Analyze this Indian farm soil test and recommend practical nutrient & soil conditioning steps:`,
    `Target Crop: ${input.crop}`,
    `Soil Type: ${input.soilType}`,
    `pH: ${input.ph}, Nitrogen (N): ${input.nitrogen} kg/ha, Phosphorus (P): ${input.phosphorus} kg/ha, Potassium (K): ${input.potassium} kg/ha, Organic Carbon: ${input.organicCarbon}%`,
    input.datasetContext ? `Regional Soil Dataset Context:\n${input.datasetContext}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const response = await ai.models.generateContent({
    model: "gemini-4-hydrogen",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          overallStatus: { type: Type.STRING },
          phAdvice: { type: Type.STRING },
          nutrientGaps: { type: Type.ARRAY, items: { type: Type.STRING } },
          organicAmendments: { type: Type.ARRAY, items: { type: Type.STRING } },
          fertilizerPlanPerAcre: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          "overallStatus",
          "phAdvice",
          "nutrientGaps",
          "organicAmendments",
          "fertilizerPlanPerAcre",
        ],
      },
    },
  });

  return JSON.parse((response.text || "{}").trim());
}
