import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { DataTable } from "./components/DataTable";
import {
  BellIcon,
  DashboardIcon,
  ExerciseIcon,
  MealsIcon,
  MoonIcon,
  SearchIcon,
  SettingsIcon,
  SunIcon,
  UsersIcon
} from "./components/Icons";
import { ExerciseForm } from "./components/ExerciseForm";
import { MealForm } from "./components/MealForm";
import { API_URL, api } from "./lib/api";
import { DashboardPage } from "./pages/DashboardPage";
import { LoginPage } from "./pages/LoginPage";
import { SettingsPage } from "./pages/SettingsPage";
import { UsersPage } from "./pages/UsersPage";
import type {
  AppSetting,
  AppSettingInput,
  DashboardData,
  Exercise,
  ExerciseInput,
  Meal,
  MealInput,
  UploadedAsset,
  User
} from "./types";

type View = "dashboard" | "users" | "meals" | "exercises" | "settings";
type Theme = "dark" | "light";
type ToastState = {
  tone: "success" | "error";
  message: string;
} | null;

const navItems: {
  id: View;
  label: string;
  icon: ReactNode;
}[] = [
  { id: "dashboard", label: "Dashboard", icon: <DashboardIcon className="nav-icon" /> },
  { id: "users", label: "Users", icon: <UsersIcon className="nav-icon" /> },
  { id: "meals", label: "Meals", icon: <MealsIcon className="nav-icon" /> },
  { id: "exercises", label: "Exercises", icon: <ExerciseIcon className="nav-icon" /> },
  { id: "settings", label: "Settings", icon: <SettingsIcon className="nav-icon" /> }
];

const defaultSettings: AppSettingInput[] = [
  { category: "BRANDING", key: "brand_name", value: "Fit Nova" },
  { category: "BRANDING", key: "website_title", value: "Fit Nova Admin Dashboard" },
  { category: "BRANDING", key: "brand_tagline", value: "" },
  { category: "BRANDING", key: "logo_url", value: "" },
  { category: "GENERAL", key: "support_email", value: "support@fitnova.app" },
  { category: "GENERAL", key: "website_url", value: "admin.fitnova.app" },
  { category: "AI", key: "gemini_api_key", value: "" },
  { category: "AI", key: "gemini_model", value: "gemini-2.0-flash" },
  { category: "PAYMENTS", key: "razorpay_key_id", value: "" },
  { category: "PAYMENTS", key: "razorpay_key_secret", value: "" },
  { category: "PAYMENTS", key: "premium_monthly_price", value: "99" },
  { category: "NOTIFICATIONS", key: "daily_motivation_time", value: "08:00" }
];

const getSettingValue = (settings: AppSettingInput[], key: string, fallback: string) =>
  settings.find((item) => item.key === key)?.value || fallback;

const resolveAssetUrl = (value: string) => {
  if (!value) {
    return "";
  }

  if (value.startsWith("http://") || value.startsWith("https://")) {
    return value;
  }

  return `${API_URL}${value.startsWith("/") ? value : `/${value}`}`;
};

export const App = () => {
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = window.localStorage.getItem("fitnova-theme");
    return saved === "dark" ? "dark" : "light";
  });
  const [identifier, setIdentifier] = useState("admin");
  const [password, setPassword] = useState("pass");
  const [token, setToken] = useState(() => window.localStorage.getItem("fitnova-token") ?? "");
  const [activeView, setActiveView] = useState<View>("dashboard");
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [settings, setSettings] = useState<AppSetting[]>([]);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("Admin console ready.");
  const [toast, setToast] = useState<ToastState>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("fitnova-theme", theme);
  }, [theme]);

  const mergedSettings = useMemo(() => {
    return defaultSettings.map((item) => {
      const existing = settings.find((setting) => setting.key === item.key);
      return existing ? { category: existing.category, key: existing.key, value: existing.value } : item;
    });
  }, [settings]);

  const brandName = getSettingValue(mergedSettings, "brand_name", "Fit Nova");
  const websiteTitle = getSettingValue(mergedSettings, "website_title", "Fit Nova Admin Dashboard");
  const tagline = getSettingValue(
    mergedSettings,
    "brand_tagline",
    ""
  );
  const logoUrl = resolveAssetUrl(getSettingValue(mergedSettings, "logo_url", ""));

  useEffect(() => {
    document.title = websiteTitle;
  }, [websiteTitle]);

  useEffect(() => {
    if (!toast) {
      return;
    }

    const timeout = window.setTimeout(() => {
      setToast(null);
    }, 2000);

    return () => window.clearTimeout(timeout);
  }, [toast]);

  const loadAdminData = async (authToken: string) => {
    const [dashboardResponse, usersResponse, mealsResponse, exercisesResponse, settingsResponse] =
      await Promise.all([
        api.getDashboard(authToken),
        api.getUsers(authToken),
        api.getMeals(authToken),
        api.getExercises(authToken),
        api.getSettings(authToken)
      ]);

    setDashboard(dashboardResponse);
    setUsers(usersResponse.users);
    setMeals(mealsResponse.meals);
    setExercises(exercisesResponse.exercises);
    setSettings(settingsResponse.settings);
  };

  useEffect(() => {
    if (!token) {
      return;
    }

    void loadAdminData(token).catch(() => {
      window.localStorage.removeItem("fitnova-token");
      setToken("");
    });
  }, [token]);

  const loginAdmin = async () => {
    try {
      setError("");
      setStatus("Signing in...");
      const response = await api.loginAdmin(identifier, password);
      await loadAdminData(response.token);
      setToken(response.token);
      window.localStorage.setItem("fitnova-token", response.token);
      setStatus("Signed in");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Sign in failed.");
      setStatus("Sign in failed");
    }
  };

  const requireToken = () => {
    if (!token) {
      throw new Error("Admin token required.");
    }
  };

  const handleUploadAsset = async (file: File): Promise<UploadedAsset> => {
    requireToken();
    try {
      setError("");
      setStatus(`Uploading ${file.name}...`);
      const response = await api.uploadAsset(token, file);
      setStatus(`${file.name} uploaded.`);
      return response.file;
    } catch (uploadError) {
      const message = uploadError instanceof Error ? uploadError.message : "Upload failed.";
      setError(message);
      setStatus("Upload failed.");
      throw uploadError;
    }
  };

  const handleCreateMeal = async (payload: MealInput) => {
    requireToken();
    try {
      setError("");
      setStatus("Saving meal...");
      await api.createMeal(token, payload);
      await loadAdminData(token);
      setStatus("Meal saved.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Failed to save meal.");
      setStatus("Meal save failed.");
      throw saveError;
    }
  };

  const handleCreateExercise = async (payload: ExerciseInput) => {
    requireToken();
    try {
      setError("");
      setStatus("Saving exercise...");
      await api.createExercise(token, payload);
      await loadAdminData(token);
      setStatus("Exercise saved.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Failed to save exercise.");
      setStatus("Exercise save failed.");
      throw saveError;
    }
  };

  const handleSaveSettings = async (items: AppSettingInput[]) => {
    requireToken();
    try {
      setError("");
      setStatus("Saving settings...");
      const response = await api.saveSettings(token, items);
      setSettings(response.settings);
      setStatus("Settings updated.");
      setToast({ tone: "success", message: "Settings updated successfully." });
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : "Failed to save settings.";
      setError(message);
      setStatus("Settings save failed.");
      setToast({ tone: "error", message });
      throw saveError;
    }
  };

  if (!token) {
    return (
      <LoginPage
        brandName={brandName}
        websiteTitle={websiteTitle}
        tagline={tagline}
        logoUrl={logoUrl}
        identifier={identifier}
        password={password}
        status={status}
        onConnect={loginAdmin}
        onIdentifierChange={setIdentifier}
        onPasswordChange={setPassword}
      />
    );
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand-block">
          <div className="brand-row">
            <div className="brand-mark">
              {logoUrl ? <img alt={brandName} src={logoUrl} /> : <span>{brandName.slice(0, 2).toUpperCase()}</span>}
            </div>
            <div>
              <h1>{websiteTitle}</h1>
            </div>
          </div>
        </div>

        <nav className="nav-stack">
          {navItems.map((item) => (
            <button
              key={item.id}
              className={item.id === activeView ? "nav-item active" : "nav-item"}
              onClick={() => setActiveView(item.id)}
              type="button"
            >
              <div className="nav-icon-box">{item.icon}</div>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </aside>

      <main className="workspace">
        <header className={`hero panel hero-${activeView}`}>
          <div className="hero-left">
            <div>
              <h2>{activeView.charAt(0).toUpperCase() + activeView.slice(1)}</h2>
            </div>
          </div>
          <div className="hero-actions">
            <label className="search-box">
              <SearchIcon className="icon-sm" />
              <input placeholder="Search" />
            </label>
            <button className="icon-button" type="button">
              <BellIcon className="icon-sm" />
            </button>
            <button
              className="icon-button"
              onClick={() => setTheme((value) => (value === "light" ? "dark" : "light"))}
              type="button"
            >
              {theme === "light" ? <MoonIcon className="icon-sm" /> : <SunIcon className="icon-sm" />}
            </button>
            <button className="secondary-button" onClick={() => setActiveView("settings")} type="button">
              Settings
            </button>
            <button
              className="secondary-button"
              onClick={() => {
                setToken("");
                window.localStorage.removeItem("fitnova-token");
                setStatus("Signed out");
              }}
              type="button"
            >
              Logout
            </button>
          </div>
        </header>

        {error ? <section className="panel error-banner">{error}</section> : null}

        {activeView === "dashboard" ? <DashboardPage dashboard={dashboard} /> : null}

        {activeView === "users" ? (
          <UsersPage users={users} />
        ) : null}

        {activeView === "meals" ? (
          <section className="stack">
            <MealForm onSubmit={handleCreateMeal} onUploadAsset={handleUploadAsset} />
            <section className="panel stack records-panel">
              <div className="section-header section-header-compact">
                <div>
                  <h3 className="section-title-compact">Meals List</h3>
                </div>
              </div>
              <DataTable
                columns={["Meal", "Calories", "Cuisine", "Goal", "Media"]}
                rows={meals.map((meal) => [
                  meal.name,
                  meal.calories.toString(),
                  meal.cuisine ?? "-",
                  meal.goalCategory,
                  meal.videoUrl || meal.photoUrl ? "Attached" : "Missing"
                ])}
              />
            </section>
          </section>
        ) : null}

        {activeView === "exercises" ? (
          <section className="stack">
            <ExerciseForm onSubmit={handleCreateExercise} onUploadAsset={handleUploadAsset} />
            <section className="panel stack records-panel">
              <div className="section-header section-header-compact">
                <div>
                  <h3 className="section-title-compact">Exercises List</h3>
                </div>
              </div>
              <DataTable
                columns={["Exercise", "Muscle Group", "Difficulty", "Equipment", "Video"]}
                rows={exercises.map((exercise) => [
                  exercise.name,
                  exercise.muscleGroup,
                  exercise.difficulty,
                  exercise.equipment ?? "-",
                  exercise.videoUrl ? "Attached" : "Missing"
                ])}
              />
            </section>
          </section>
        ) : null}

        {activeView === "settings" ? (
          <SettingsPage
            settings={mergedSettings}
            onSave={handleSaveSettings}
            onUploadAsset={handleUploadAsset}
          />
        ) : null}
      </main>

      {toast ? (
        <div className={`toast toast-${toast.tone}`} role="status">
          <span className="toast-dot" />
          <span>{toast.message}</span>
        </div>
      ) : null}
    </div>
  );
};
