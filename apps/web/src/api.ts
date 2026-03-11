import type {
  AuthUser,
  Exercise,
  FoodAnalysis,
  Meal,
  Profile,
  ProgressResponse,
  Reminder
} from "./types";

export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080";

const json = async <T>(path: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {})
    }
  });

  if (!response.ok) {
    const data = (await response.json().catch(() => ({ message: "Request failed." }))) as { message?: string };
    throw new Error(data.message ?? "Request failed.");
  }

  return response.json();
};

export const api = {
  register: (body: { name: string; email: string; password: string }) =>
    json<{ token: string; user: AuthUser }>("/auth/register", {
      method: "POST",
      body: JSON.stringify(body)
    }),
  login: (body: { email: string; password: string }) =>
    json<{ token: string; user: AuthUser }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(body)
    }),
  profile: (token: string) =>
    json<{ user: Profile }>("/user/profile", {
      headers: { Authorization: `Bearer ${token}` }
    }),
  updateProfile: (token: string, body: Partial<Profile>) =>
    json<{ user: Profile }>("/user/profile", {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(body)
    }),
  meals: () => json<{ meals: Meal[] }>("/meals"),
  exercises: () => json<{ exercises: Exercise[] }>("/exercises"),
  progress: (token: string) =>
    json<ProgressResponse>("/progress", {
      headers: { Authorization: `Bearer ${token}` }
    }),
  reminders: (token: string) =>
    json<{ reminders: Reminder[] }>("/reminders", {
      headers: { Authorization: `Bearer ${token}` }
    }),
  createReminder: (token: string, body: { type: string; title: string; time: string; frequency: string }) =>
    json<{ reminder: Reminder }>("/reminders", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(body)
    }),
  analyzeFood: (token: string, foodName: string) =>
    json<{ analysis: FoodAnalysis }>("/food/analyze", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ foodName })
    }),
  logFood: (
    token: string,
    body: {
      foodName: string;
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
      source?: string;
    }
  ) =>
    json<{ log: { id: string } }>("/log/food", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(body)
    }),
  analyzeFoodImage: async (token: string, image: File) => {
    const formData = new FormData();
    formData.append("image", image);

    const response = await fetch(`${API_URL}/food/analyze-image`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData
    });

    if (!response.ok) {
      const data = (await response.json().catch(() => ({ message: "Image analysis failed." }))) as { message?: string };
      throw new Error(data.message ?? "Image analysis failed.");
    }

    return response.json() as Promise<{ analysis: FoodAnalysis }>;
  }
};
