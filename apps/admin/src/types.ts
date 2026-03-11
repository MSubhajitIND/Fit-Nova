export type DashboardMetrics = {
  users: number;
  meals: number;
  exercises: number;
  programs?: number;
  subscriptions: number;
  revenueInr: number;
  freeUsers: number;
  averageBmi?: number;
};

export type DashboardData = {
  metrics: DashboardMetrics;
  recentUsers: User[];
  recentPayments: RecentPayment[];
};

export type User = {
  id: string;
  name: string;
  email: string;
  role: string;
  subscriptionStatus: string;
  createdAt?: string;
};

export type RecentPayment = {
  id: string;
  amountPaise: number;
  status: string;
  planCode: string;
  createdAt: string;
  userName: string;
};

export type Meal = {
  id: string;
  name: string;
  calories: number;
  cuisine?: string | null;
  goalCategory: string;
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

export type MealInput = {
  name: string;
  slug: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  cuisine?: string;
  goalCategory: "FAT_LOSS" | "MUSCLE_GAIN" | "MAINTENANCE";
  mealType: "BREAKFAST" | "LUNCH" | "DINNER" | "SNACK";
  photoUrl?: string;
  videoUrl?: string;
  ingredients: string[];
  recipeSteps: string[];
};

export type ExerciseInput = {
  name: string;
  muscleGroup: string;
  difficulty: string;
  equipment?: string;
  videoUrl?: string;
  instructions: string[];
};

export type AppSetting = {
  id: string;
  category: "GENERAL" | "AUTH" | "AI" | "PAYMENTS" | "BRANDING" | "NOTIFICATIONS";
  key: string;
  value: string;
};

export type AppSettingInput = {
  category: AppSetting["category"];
  key: string;
  value: string;
};

export type UploadedAsset = {
  name: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
};
