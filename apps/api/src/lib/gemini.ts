import { GoogleGenAI } from "@google/genai";

import { config } from "../config.js";

type FoodAnalysisInput = {
  foodName: string;
  userContext?: {
    bmi?: number | null;
    goal?: string | null;
    dailyCalories?: number | null;
  };
};

type ImageAnalysisInput = {
  imageBase64: string;
  mimeType: string;
  userContext?: FoodAnalysisInput["userContext"];
};

type FoodAnalysisResult = {
  food: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  healthScore: "HEALTHY" | "MODERATE" | "LIMIT";
  advice: string;
  personalizedAdvice: string;
  source: "gemini" | "qwen" | "fallback";
};

const ai = config.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: config.GEMINI_API_KEY }) : null;

const buildFallback = ({ foodName, userContext }: FoodAnalysisInput): FoodAnalysisResult => {
  const normalized = foodName.toLowerCase();

  const presets: Record<string, Omit<FoodAnalysisResult, "food" | "personalizedAdvice" | "source">> = {
    "chicken biryani": {
      calories: 450,
      protein: 20,
      carbs: 50,
      fat: 18,
      healthScore: "MODERATE",
      advice: "High in carbs and oil. Better for lunch than dinner."
    },
    "paneer butter masala": {
      calories: 420,
      protein: 14,
      carbs: 18,
      fat: 32,
      healthScore: "LIMIT",
      advice: "Rich in fat because of butter and cream."
    },
    "egg curry": {
      calories: 280,
      protein: 16,
      carbs: 8,
      fat: 18,
      healthScore: "HEALTHY",
      advice: "Solid protein source with moderate fat."
    }
  };

  const preset = presets[normalized] ?? {
    calories: 300,
    protein: 12,
    carbs: 30,
    fat: 12,
    healthScore: "MODERATE" as const,
    advice: "Use AI analysis for a more accurate nutrition breakdown."
  };

  const personalizedAdvice =
    userContext?.goal === "FAT_LOSS"
      ? "Keep portions controlled and fit this into your calorie target."
      : userContext?.goal === "MUSCLE_GAIN"
        ? "This can work well if it supports your protein target."
        : "This is acceptable when balanced with the rest of your day.";

  return {
    food: foodName,
    ...preset,
    personalizedAdvice,
    source: "fallback"
  };
};

const buildPrompt = (details: { subject: string; userContext?: FoodAnalysisInput["userContext"] }) => `
You are a nutrition assistant for a fitness app.
Analyze this food and return strict JSON only.

Food: ${details.subject}
User BMI: ${details.userContext?.bmi ?? "unknown"}
User Goal: ${details.userContext?.goal ?? "unknown"}
Daily calorie target: ${details.userContext?.dailyCalories ?? "unknown"}

JSON shape:
{
  "food": "string",
  "calories": number,
  "protein": number,
  "carbs": number,
  "fat": number,
  "healthScore": "HEALTHY|MODERATE|LIMIT",
  "advice": "string",
  "personalizedAdvice": "string"
}
`.trim();

const parseAnalysis = (text?: string | null): Omit<FoodAnalysisResult, "source"> | null => {
  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text) as Omit<FoodAnalysisResult, "source">;
  } catch {
    return null;
  }
};

const generateWithGemini = async (
  contents: string | Array<{ text?: string; inlineData?: { mimeType: string; data: string } }>
): Promise<Omit<FoodAnalysisResult, "source"> | null> => {
  if (!ai) {
    return null;
  }

  try {
    const response = await ai.models.generateContent({
      model: config.GEMINI_MODEL,
      contents,
      config: {
        temperature: 0.2,
        responseMimeType: "application/json"
      }
    });

    return parseAnalysis(response.text);
  } catch {
    return null;
  }
};

export const analyzeFoodWithGemini = async (input: FoodAnalysisInput): Promise<FoodAnalysisResult> => {
  if (config.AI_PROVIDER !== "gemini") {
    return buildFallback(input);
  }

  const parsed = await generateWithGemini(buildPrompt({ subject: input.foodName, userContext: input.userContext }));

  return parsed
    ? {
        ...parsed,
        source: "gemini"
      }
    : buildFallback(input);
};

export const analyzeFoodImageWithGemini = async (input: ImageAnalysisInput): Promise<FoodAnalysisResult> => {
  if (config.AI_PROVIDER !== "gemini") {
    return buildFallback({ foodName: "Uploaded food image", userContext: input.userContext });
  }

  const parsed = await generateWithGemini([
    {
      inlineData: {
        mimeType: input.mimeType,
        data: input.imageBase64
      }
    },
    {
      text: buildPrompt({ subject: "Food visible in uploaded image", userContext: input.userContext })
    }
  ]);

  return parsed
    ? {
        ...parsed,
        source: "gemini"
      }
    : buildFallback({ foodName: "Uploaded food image", userContext: input.userContext });
};
