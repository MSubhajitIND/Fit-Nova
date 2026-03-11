export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  subscriptionStatus: string;
};

export type Meal = {
  id: string;
  name: string;
  calories: number;
  cuisine?: string | null;
  goalCategory: string;
  mealType: string;
  photoUrl?: string | null;
  videoUrl?: string | null;
};

export type Exercise = {
  id: string;
  name: string;
  muscleGroup: string;
  difficulty: string;
  equipment?: string | null;
  videoUrl?: string | null;
};

export type Reminder = {
  id: string;
  type: string;
  title: string;
  time: string;
  frequency: string;
  enabled?: boolean;
};

export type Profile = {
  id: string;
  name: string;
  email: string;
  age?: number | null;
  gender?: string | null;
  heightCm?: number | null;
  weightKg?: number | null;
  goal?: string | null;
  activityLevel?: string | null;
  cuisinePreference?: string | null;
  bmi?: number | null;
  dailyCalories?: number | null;
  waterTargetMl?: number | null;
  proteinTargetG?: number | null;
  carbsTargetG?: number | null;
  fatTargetG?: number | null;
  stepsTarget?: number | null;
  subscriptionStatus: string;
};

export type FoodAnalysis = {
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

export type FoodLog = {
  id: string;
  foodName: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  source?: string | null;
  loggedAt: string;
};

export type ProgressResponse = {
  summary: {
    bmi?: number | null;
    dailyCalories?: number | null;
    waterTargetMl?: number | null;
    proteinTargetG?: number | null;
    carbsTargetG?: number | null;
    fatTargetG?: number | null;
    stepsTarget?: number | null;
  };
  today: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    waterMl: number;
    steps: number;
    latestWeightKg?: number | null;
    meals: FoodLog[];
    achievement: {
      calories: number | null;
      protein: number | null;
      carbs: number | null;
      fat: number | null;
      water: number | null;
      steps: number | null;
    };
  };
  charts: {
    foodLogs: Array<{ loggedAt: string; calories: number }>;
    waterLogs: Array<{ loggedAt: string; amountMl: number }>;
    stepLogs: Array<{ loggedAt: string; steps: number }>;
    weightLogs: Array<{ loggedAt: string; weightKg: number }>;
  };
};
