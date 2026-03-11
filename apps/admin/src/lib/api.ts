import type {
  AppSetting,
  AppSettingInput,
  DashboardData,
  Exercise,
  Meal,
  UploadedAsset,
  User
} from "../types";

export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080";

type JsonRequestOptions = {
  method?: string;
  body?: unknown;
  token: string;
};

const getErrorMessage = async (response: Response) => {
  try {
    const data = (await response.json()) as { message?: string };
    return data.message ?? `Request failed: ${response.status}`;
  } catch {
    return `Request failed: ${response.status}`;
  }
};

const jsonRequest = async <T>(path: string, options: JsonRequestOptions): Promise<T> => {
  const response = await fetch(`${API_URL}${path}`, {
    method: options.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${options.token}`
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  if (!response.ok) {
    throw new Error(await getErrorMessage(response));
  }

  return response.json();
};

export const api = {
  loginAdmin: (identifier: string, password: string) =>
    jsonRequest<{ token: string; admin: { id: string; name: string } }>("/admin/login", {
      method: "POST",
      token: "",
      body: { identifier, password }
    }),
  getDashboard: (token: string) =>
    jsonRequest<DashboardData>("/admin/dashboard", { token }),
  getUsers: (token: string) => jsonRequest<{ users: User[] }>("/admin/users", { token }),
  getMeals: (token: string) => jsonRequest<{ meals: Meal[] }>("/admin/meals", { token }),
  getExercises: (token: string) =>
    jsonRequest<{ exercises: Exercise[] }>("/admin/exercises", { token }),
  getSettings: (token: string) =>
    jsonRequest<{ settings: AppSetting[] }>("/admin/settings", { token }),
  saveSettings: (token: string, items: AppSettingInput[]) =>
    jsonRequest<{ settings: AppSetting[] }>("/admin/settings", {
      token,
      method: "PUT",
      body: { items }
    }),
  createMeal: (token: string, body: unknown) =>
    jsonRequest("/admin/meal", { token, method: "POST", body }),
  createExercise: (token: string, body: unknown) =>
    jsonRequest("/admin/exercise", { token, method: "POST", body }),
  uploadAsset: async (token: string, file: File) => {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch(`${API_URL}/admin/upload`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`
      },
      body: formData
    });

    if (!response.ok) {
      throw new Error(await getErrorMessage(response));
    }

    return response.json() as Promise<{ file: UploadedAsset }>;
  }
};
