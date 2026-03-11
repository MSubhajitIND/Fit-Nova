import { useEffect, useState } from "react";

import { API_URL, api } from "./api";
import type { Exercise, FoodAnalysis, Meal, Profile, ProgressResponse, Reminder } from "./types";

type View = "dashboard" | "food" | "meals" | "exercises" | "reminders" | "profile";
type ToastState = {
  tone: "success" | "error";
  message: string;
} | null;

const views: View[] = ["dashboard", "food", "meals", "exercises", "reminders", "profile"];

const viewLabels: Record<View, string> = {
  dashboard: "Dashboard",
  food: "Food AI",
  meals: "Meals",
  exercises: "Exercises",
  reminders: "Reminders",
  profile: "Profile"
};

const SidebarIcon = ({ view }: { view: View }) => {
  switch (view) {
    case "dashboard":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 4h7v7H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 13h7v7H4z" />
        </svg>
      );
    case "food":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 3v8M11 3v8M9 11v10M16 3c-1.7 1.4-3 3.7-3 6.5S14.3 14.6 16 16V21M7 7h4" />
        </svg>
      );
    case "meals":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 12h18M5 12a7 7 0 1 1 14 0M7 16h10" />
        </svg>
      );
    case "exercises":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 9h4l2 2 2-2h6M7 15h4l2-2 2 2h2M3 7l2 2-2 2M21 7l-2 2 2 2" />
        </svg>
      );
    case "reminders":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 21a2.5 2.5 0 0 0 2.4-2h-4.8A2.5 2.5 0 0 0 12 21ZM6 17h12l-1.4-2.1V10a4.6 4.6 0 1 0-9.2 0v4.9Z" />
        </svg>
      );
    case "profile":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4ZM5 20a7 7 0 0 1 14 0" />
        </svg>
      );
  }
};

const activityMultipliers: Record<string, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  athlete: 1.9
};

const calculateRecommendedCalories = (profile: Profile | null) => {
  if (!profile?.age || !profile?.heightCm || !profile?.weightKg || !profile?.gender) {
    return null;
  }

  const base =
    profile.gender.toLowerCase() === "male"
      ? 10 * profile.weightKg + 6.25 * profile.heightCm - 5 * profile.age + 5
      : 10 * profile.weightKg + 6.25 * profile.heightCm - 5 * profile.age - 161;

  const multiplier = activityMultipliers[(profile.activityLevel ?? "moderate").toLowerCase()] ?? 1.55;
  const maintenance = Math.round(base * multiplier);

  if (profile.goal === "FAT_LOSS") {
    return Math.max(maintenance - 300, 1200);
  }

  if (profile.goal === "MUSCLE_GAIN") {
    return maintenance + 250;
  }

  return maintenance;
};

const portionOptions = [
  { label: "Small", value: 0.75 },
  { label: "Regular", value: 1 },
  { label: "Large", value: 1.5 },
  { label: "Double", value: 2 }
];

const formatGoalLabel = (value?: string | null) => value?.split("_").join(" ").toLowerCase() ?? "maintenance";
const formatPercent = (value: number | null) => (value === null ? "-" : `${Math.round(value * 100)}%`);
const scaledValue = (value: number, multiplier: number) => Math.round(value * multiplier);
const toApiAssetUrl = (value?: string | null) => {
  if (!value) {
    return "";
  }

  if (value.startsWith("http://") || value.startsWith("https://")) {
    return value;
  }

  return `${API_URL}${value.startsWith("/") ? value : `/${value}`}`;
};

const getYoutubeEmbedUrl = (value?: string | null) => {
  if (!value) {
    return "";
  }

  try {
    const url = new URL(value);

    if (url.hostname.includes("youtu.be")) {
      const videoId = url.pathname.replace("/", "");
      return videoId ? `https://www.youtube.com/embed/${videoId}` : "";
    }

    if (url.hostname.includes("youtube.com")) {
      if (url.pathname.startsWith("/embed/")) {
        const videoId = url.pathname.replace("/embed/", "");
        return videoId ? `https://www.youtube.com/embed/${videoId}` : "";
      }

      if (url.pathname.startsWith("/shorts/")) {
        const videoId = url.pathname.replace("/shorts/", "");
        return videoId ? `https://www.youtube.com/embed/${videoId}` : "";
      }

      const videoId = url.searchParams.get("v");
      return videoId ? `https://www.youtube.com/embed/${videoId}` : "";
    }
  } catch {
    return "";
  }

  return "";
};

const MediaPlayer = ({ url, title }: { url?: string | null; title: string }) => {
  const youtubeUrl = getYoutubeEmbedUrl(url);

  if (!url) {
    return null;
  }

  if (youtubeUrl) {
    return (
      <div className="media-embed">
        <iframe
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          src={youtubeUrl}
          title={title}
        />
      </div>
    );
  }

  return <video className="media-player" controls preload="metadata" src={toApiAssetUrl(url)} />;
};

const sanitizeProfilePayload = (profile: Profile) => {
  const payload: Record<string, string | number> = {};

  if (profile.name.trim()) payload.name = profile.name.trim();
  if (typeof profile.age === "number") payload.age = profile.age;
  if (profile.gender) payload.gender = profile.gender;
  if (typeof profile.heightCm === "number") payload.heightCm = profile.heightCm;
  if (typeof profile.weightKg === "number") payload.weightKg = profile.weightKg;
  if (typeof profile.dailyCalories === "number") payload.dailyCalories = profile.dailyCalories;
  if (profile.goal) payload.goal = profile.goal;
  if (profile.activityLevel) payload.activityLevel = profile.activityLevel;
  if (profile.cuisinePreference) payload.cuisinePreference = profile.cuisinePreference;

  return payload;
};

export const App = () => {
  const [token, setToken] = useState(() => localStorage.getItem("fitnova-user-token") ?? "");
  const [mode, setMode] = useState<"login" | "register">("login");
  const [view, setView] = useState<View>("dashboard");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [message, setMessage] = useState("");
  const [toast, setToast] = useState<ToastState>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [progress, setProgress] = useState<ProgressResponse | null>(null);
  const [analysis, setAnalysis] = useState<FoodAnalysis | null>(null);
  const [foodQuery, setFoodQuery] = useState("");
  const [portionLabel, setPortionLabel] = useState("Regular");
  const [portionMultiplier, setPortionMultiplier] = useState(1);
  const [selectedExerciseGroup, setSelectedExerciseGroup] = useState("");
  const [selectedMealGroup, setSelectedMealGroup] = useState("");
  const [reminderForm, setReminderForm] = useState({
    type: "MEDICINE",
    title: "",
    time: "08:00",
    frequency: "Daily"
  });
  const activeViewTitle = viewLabels[view];

  const loadUserData = async (authToken: string) => {
    const [profileResponse, mealsResponse, exercisesResponse, remindersResponse, progressResponse] = await Promise.all([
      api.profile(authToken),
      api.meals(),
      api.exercises(),
      api.reminders(authToken),
      api.progress(authToken)
    ]);

    setProfile(profileResponse.user);
    setMeals(mealsResponse.meals);
    setExercises(exercisesResponse.exercises);
    setReminders(remindersResponse.reminders);
    setProgress(progressResponse);
  };

  useEffect(() => {
    if (!token) {
      return;
    }

    void loadUserData(token).catch((error: Error) => {
      setToast({ tone: "error", message: error.message });
    });
  }, [token]);

  useEffect(() => {
    if (!toast) {
      return;
    }

    const timeout = window.setTimeout(() => setToast(null), 2000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const submitAuth = async () => {
    const payload = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      password: form.password
    };

    if (mode === "register" && payload.name.length < 2) {
      setMessage("Name must be at least 2 characters.");
      return;
    }

    if (!payload.email || !payload.email.includes("@")) {
      setMessage("Enter a valid email address.");
      return;
    }

    if (payload.password.length < 6) {
      setMessage("Password must be at least 6 characters.");
      return;
    }

    try {
      const response =
        mode === "login"
          ? await api.login({ email: payload.email, password: payload.password })
          : await api.register(payload);
      localStorage.setItem("fitnova-user-token", response.token);
      setToken(response.token);
      setToast({ tone: "success", message: mode === "login" ? "Signed in." : "Account created." });
    } catch (error) {
      setToast({ tone: "error", message: error instanceof Error ? error.message : "Authentication failed." });
    }
  };

  const recommendedCalories = calculateRecommendedCalories(profile);
  const analysisPreview = analysis
    ? {
        calories: scaledValue(analysis.calories, portionMultiplier),
        protein: scaledValue(analysis.protein, portionMultiplier),
        carbs: scaledValue(analysis.carbs, portionMultiplier),
        fat: scaledValue(analysis.fat, portionMultiplier)
      }
    : null;
  const todayProgress = progress?.today;
  const todaysMeals = todayProgress?.meals ?? [];
  const todaysAchievement = todayProgress?.achievement;
  const exerciseGroups = Array.from(new Set(exercises.map((item) => item.muscleGroup))).filter(Boolean);
  const mealGroups = Array.from(new Set(meals.map((item) => item.mealType))).filter(Boolean);
  const visibleExercises = selectedExerciseGroup ? exercises.filter((item) => item.muscleGroup === selectedExerciseGroup) : [];
  const visibleMeals = selectedMealGroup ? meals.filter((item) => item.mealType === selectedMealGroup) : [];

  useEffect(() => {
    if (!selectedExerciseGroup && exerciseGroups.length) {
      setSelectedExerciseGroup(exerciseGroups[0]);
    }
  }, [exerciseGroups, selectedExerciseGroup]);

  useEffect(() => {
    if (!selectedMealGroup && mealGroups.length) {
      setSelectedMealGroup(mealGroups[0]);
    }
  }, [mealGroups, selectedMealGroup]);

  if (!token) {
    return (
      <div className="auth-shell">
        <div className="auth-panel">
          <div className="brand-pill">Fit Nova</div>
          <h1>Personal fitness, meals and progress.</h1>
          <p className="muted-copy">Use email and password to access your account.</p>
          {mode === "register" ? <p className="muted-copy">Name: 2+ chars. Password: 6+ chars.</p> : null}
          {mode === "register" ? (
            <input placeholder="Name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          ) : null}
          <input placeholder="Email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
          <input
            placeholder="Password"
            type="password"
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
          />
          <button onClick={() => void submitAuth()} type="button">
            {mode === "login" ? "Login" : "Create account"}
          </button>
          <button className="ghost" onClick={() => setMode(mode === "login" ? "register" : "login")} type="button">
            {mode === "login" ? "Need an account?" : "Already have an account?"}
          </button>
          {toast ? <p className="auth-message">{toast.message}</p> : null}
        </div>
      </div>
    );
  }

  return (
    <div className="user-shell">
      <aside className="user-sidebar">
        <div className="user-sidebar-head">
          <div className="sidebar-brand">
            <div className="sidebar-logo" aria-hidden="true">
              <span>FN</span>
            </div>
            <div className="sidebar-brand-copy">
              <strong>Fit Nova</strong>
              <span>Member Dashboard</span>
            </div>
          </div>
          <div className="sidebar-user-card">
            <h2>{profile?.name ?? "User"}</h2>
            <p className="muted-copy">{profile?.email ?? ""}</p>
            <div className="subscription-chip">{profile?.subscriptionStatus ?? "FREE"}</div>
          </div>
        </div>
        <nav>
          {views.map((item) => (
            <button
              key={item}
              className={item === view ? "nav-link active" : "nav-link"}
              onClick={() => setView(item)}
              type="button"
            >
              <span className="nav-link-icon">
                <SidebarIcon view={item} />
              </span>
              <span>{viewLabels[item]}</span>
            </button>
          ))}
        </nav>
        <button
          className="ghost"
          onClick={() => {
            localStorage.removeItem("fitnova-user-token");
            setToken("");
          }}
          type="button"
        >
          Logout
        </button>
      </aside>

      <main className="user-main">
        <section className="panel section-header">
          <div>
            <div className="section-eyebrow">Fit Nova</div>
            <h1>{activeViewTitle}</h1>
          </div>
        </section>

        {view === "dashboard" ? (
          <section className="stack">
            <section className="hero-panel">
              <div>
                <div className="brand-pill">Today</div>
                <h1>{profile?.name ? `Welcome back, ${profile.name.split(" ")[0]}` : "Welcome back"}</h1>
                <p className="muted-copy">Track meals, workouts, water and progress from one place.</p>
              </div>
              <div className="hero-stat">
                <strong>{profile?.dailyCalories ?? "-"}</strong>
                <span>Daily calories</span>
              </div>
            </section>
            <section className="stat-grid">
              <article className="panel stat-card">
                <span>BMI</span>
                <strong>{profile?.bmi ?? "-"}</strong>
                <small>{formatGoalLabel(profile?.goal)}</small>
              </article>
              <article className="panel stat-card">
                <span>Water target</span>
                <strong>{profile?.waterTargetMl ?? "-"}</strong>
                <small>ml per day</small>
              </article>
              <article className="panel stat-card">
                <span>Protein target</span>
                <strong>{profile?.proteinTargetG ?? "-"}</strong>
                <small>grams</small>
              </article>
              <article className="panel stat-card">
                <span>Steps target</span>
                <strong>{profile?.stepsTarget ?? "-"}</strong>
                <small>daily</small>
              </article>
            </section>
            <section className="grid-two">
              <article className="panel">
                <h3>Daily targets</h3>
                <div className="dashboard-list">
                  <p><span>Calories</span><strong>{todayProgress?.calories ?? 0} / {progress?.summary.dailyCalories ?? "-"}</strong></p>
                  <p><span>Protein</span><strong>{todayProgress?.protein ?? 0} g / {progress?.summary.proteinTargetG ?? "-"}</strong></p>
                  <p><span>Carbs</span><strong>{todayProgress?.carbs ?? 0} g / {progress?.summary.carbsTargetG ?? "-"}</strong></p>
                  <p><span>Fat</span><strong>{todayProgress?.fat ?? 0} g / {progress?.summary.fatTargetG ?? "-"}</strong></p>
                  <p><span>Water</span><strong>{todayProgress?.waterMl ?? 0} ml / {progress?.summary.waterTargetMl ?? "-"}</strong></p>
                  <p><span>Steps</span><strong>{todayProgress?.steps ?? 0} / {progress?.summary.stepsTarget ?? "-"}</strong></p>
                </div>
              </article>
              <article className="panel">
                <h3>Achievement status</h3>
                <div className="dashboard-list">
                  <p><span>Calories</span><strong>{formatPercent(todaysAchievement?.calories ?? null)}</strong></p>
                  <p><span>Protein</span><strong>{formatPercent(todaysAchievement?.protein ?? null)}</strong></p>
                  <p><span>Carbs</span><strong>{formatPercent(todaysAchievement?.carbs ?? null)}</strong></p>
                  <p><span>Fat</span><strong>{formatPercent(todaysAchievement?.fat ?? null)}</strong></p>
                  <p><span>Water</span><strong>{formatPercent(todaysAchievement?.water ?? null)}</strong></p>
                  <p><span>Steps</span><strong>{formatPercent(todaysAchievement?.steps ?? null)}</strong></p>
                </div>
              </article>
            </section>
            <section className="grid-two">
              <article className="panel">
                <h3>Today&apos;s meals</h3>
                <div className="dashboard-list">
                  {todaysMeals.length ? (
                    todaysMeals.slice(0, 4).map((item) => (
                      <p key={item.id}><span>{item.foodName}</span><strong>{item.calories} kcal</strong></p>
                    ))
                  ) : (
                    <p><span>No meals logged yet</span><strong>Start with Food AI</strong></p>
                  )}
                </div>
              </article>
              <article className="panel">
                <h3>Quick picks</h3>
                <div className="dashboard-list">
                  <p><span>Meals available</span><strong>{meals.length}</strong></p>
                  <p><span>Exercise tutorials</span><strong>{exercises.length}</strong></p>
                  <p><span>Reminders active</span><strong>{reminders.length}</strong></p>
                  <p><span>Latest weight</span><strong>{todayProgress?.latestWeightKg ?? profile?.weightKg ?? "-"} kg</strong></p>
                </div>
              </article>
            </section>
          </section>
        ) : null}

        {view === "food" ? (
          <section className="stack">
            <article className="panel">
              <h3>Food analysis</h3>
              <p className="muted-copy">Search food, select portion size, then save it into your daily calories.</p>
              <div className="inline-form">
                <input value={foodQuery} onChange={(event) => setFoodQuery(event.target.value)} placeholder="Search food" />
                <select
                  value={portionLabel}
                  onChange={(event) => {
                    const selected = portionOptions.find((item) => item.label === event.target.value);
                    setPortionLabel(event.target.value);
                    setPortionMultiplier(selected?.value ?? 1);
                  }}
                >
                  {portionOptions.map((item) => (
                    <option key={item.label} value={item.label}>
                      {item.label}
                    </option>
                  ))}
                </select>
                <button
                  onClick={async () => {
                    try {
                      const result = await api.analyzeFood(token, foodQuery);
                      setAnalysis(result.analysis);
                    } catch (error) {
                      setToast({
                        tone: "error",
                        message: error instanceof Error ? error.message : "Food analysis failed."
                      });
                    }
                  }}
                  type="button"
                >
                  Analyze
                </button>
                <label className="upload-inline">
                  Upload image
                  <input
                    accept="image/*"
                    onChange={async (event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      try {
                        const result = await api.analyzeFoodImage(token, file);
                        setAnalysis(result.analysis);
                      } catch (error) {
                        setToast({
                          tone: "error",
                          message: error instanceof Error ? error.message : "Image analysis failed."
                        });
                      }
                    }}
                    type="file"
                  />
                </label>
              </div>
            </article>
            {analysis ? (
              <article className="panel">
                <h3>{analysis.food}</h3>
                <div className="dashboard-list">
                  <p><span>Portion size</span><strong>{portionLabel}</strong></p>
                  <p><span>Calories</span><strong>{analysisPreview?.calories ?? analysis.calories} kcal</strong></p>
                  <p><span>Protein</span><strong>{analysisPreview?.protein ?? analysis.protein} g</strong></p>
                  <p><span>Carbs</span><strong>{analysisPreview?.carbs ?? analysis.carbs} g</strong></p>
                  <p><span>Fat</span><strong>{analysisPreview?.fat ?? analysis.fat} g</strong></p>
                  <p><span>Health score</span><strong>{analysis.healthScore}</strong></p>
                </div>
                <p>{analysis.advice}</p>
                <p>{analysis.personalizedAdvice}</p>
                <button
                  onClick={async () => {
                    try {
                      await api.logFood(token, {
                        foodName: `${analysis.food} (${portionLabel})`,
                        calories: analysisPreview?.calories ?? analysis.calories,
                        protein: analysisPreview?.protein ?? analysis.protein,
                        carbs: analysisPreview?.carbs ?? analysis.carbs,
                        fat: analysisPreview?.fat ?? analysis.fat,
                        source: analysis.source.toUpperCase()
                      });
                      await loadUserData(token);
                      setView("dashboard");
                      setToast({ tone: "success", message: "Meal saved to today." });
                    } catch (error) {
                      setToast({
                        tone: "error",
                        message: error instanceof Error ? error.message : "Failed to save meal."
                      });
                    }
                  }}
                  type="button"
                >
                  Save meal
                </button>
              </article>
            ) : null}
            <article className="panel">
              <h3>Today&apos;s meal history</h3>
              <div className="dashboard-list">
                {todaysMeals.length ? (
                  todaysMeals.map((item) => (
                    <p key={item.id}>
                      <span>{item.foodName}</span>
                      <strong>{item.calories} kcal</strong>
                    </p>
                  ))
                ) : (
                  <p><span>No food logs yet</span><strong>Add your first meal</strong></p>
                )}
              </div>
            </article>
          </section>
        ) : null}

        {view === "meals" ? (
          <section className="stack">
            <section className="grid-cards">
              {mealGroups.map((group) => (
                <button
                  key={group}
                  className={selectedMealGroup === group ? "panel media-group-card active" : "panel media-group-card"}
                  onClick={() => setSelectedMealGroup(group)}
                  type="button"
                >
                  <h3>{group.toLowerCase()}</h3>
                  <p>{meals.filter((item) => item.mealType === group).length} meals</p>
                </button>
              ))}
            </section>
            {selectedMealGroup ? (
              <section className="grid-cards">
                {visibleMeals.map((meal) => (
                  <article className="panel media-card" key={meal.id}>
                    {meal.photoUrl ? <img alt={meal.name} className="media-cover" src={toApiAssetUrl(meal.photoUrl)} /> : null}
                    <h3>{meal.name}</h3>
                    <p>{meal.calories} kcal</p>
                    <p>{meal.cuisine ?? "General"}</p>
                    <p>{meal.goalCategory}</p>
                    <MediaPlayer title={meal.name} url={meal.videoUrl} />
                  </article>
                ))}
              </section>
            ) : null}
          </section>
        ) : null}

        {view === "exercises" ? (
          <section className="stack">
            <section className="grid-cards">
              {exerciseGroups.map((group) => (
                <button
                  key={group}
                  className={selectedExerciseGroup === group ? "panel media-group-card active" : "panel media-group-card"}
                  onClick={() => setSelectedExerciseGroup(group)}
                  type="button"
                >
                  <h3>{group}</h3>
                  <p>{exercises.filter((item) => item.muscleGroup === group).length} exercises</p>
                </button>
              ))}
            </section>
            {selectedExerciseGroup ? (
              <section className="grid-cards">
                {visibleExercises.map((exercise) => (
                  <article className="panel media-card" key={exercise.id}>
                    <h3>{exercise.name}</h3>
                    <p>{exercise.difficulty}</p>
                    <p>{exercise.equipment ?? "Bodyweight"}</p>
                    <MediaPlayer title={exercise.name} url={exercise.videoUrl} />
                  </article>
                ))}
              </section>
            ) : null}
          </section>
        ) : null}

        {view === "reminders" ? (
          <section className="stack">
            <article className="panel">
              <h3>Create reminder</h3>
              <div className="profile-form">
                <select
                  value={reminderForm.type}
                  onChange={(event) => setReminderForm({ ...reminderForm, type: event.target.value })}
                >
                  <option value="MEDICINE">Medicine</option>
                  <option value="WATER">Water</option>
                  <option value="SKINCARE">Skincare</option>
                  <option value="WORKOUT">Workout</option>
                </select>
                <input
                  placeholder="Title"
                  value={reminderForm.title}
                  onChange={(event) => setReminderForm({ ...reminderForm, title: event.target.value })}
                />
                <input
                  type="time"
                  value={reminderForm.time}
                  onChange={(event) => setReminderForm({ ...reminderForm, time: event.target.value })}
                />
                <select
                  value={reminderForm.frequency}
                  onChange={(event) => setReminderForm({ ...reminderForm, frequency: event.target.value })}
                >
                  <option value="Daily">Daily</option>
                  <option value="Every 2 hours">Every 2 hours</option>
                  <option value="Every 4 hours">Every 4 hours</option>
                  <option value="Weekdays">Weekdays</option>
                  <option value="Custom">Custom</option>
                </select>
                <button
                  onClick={async () => {
                    try {
                      const response = await api.createReminder(token, reminderForm);
                      setReminders((current) => [response.reminder, ...current]);
                      setReminderForm({ type: "MEDICINE", title: "", time: "08:00", frequency: "Daily" });
                      setToast({ tone: "success", message: "Reminder created." });
                    } catch (error) {
                      setToast({
                        tone: "error",
                        message: error instanceof Error ? error.message : "Reminder creation failed."
                      });
                    }
                  }}
                  type="button"
                >
                  Add reminder
                </button>
              </div>
            </article>
            <article className="panel">
              <h3>Reminder list</h3>
              <div className="dashboard-list">
                {reminders.map((reminder) => (
                  <p key={reminder.id}>
                    <span>{reminder.title} · {reminder.type}</span>
                    <strong>{reminder.time} · {reminder.frequency}</strong>
                  </p>
                ))}
              </div>
            </article>
          </section>
        ) : null}

        {view === "profile" && profile ? (
          <section className="panel profile-form">
            <h3>Profile</h3>
            <input value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} />
            <input
              value={profile.age ?? ""}
              onChange={(event) => setProfile({ ...profile, age: Number(event.target.value) || null })}
              placeholder="Age"
            />
            <select
              value={profile.gender ?? ""}
              onChange={(event) => setProfile({ ...profile, gender: event.target.value })}
            >
              <option value="">Gender</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
            <input
              value={profile.heightCm ?? ""}
              onChange={(event) => setProfile({ ...profile, heightCm: Number(event.target.value) || null })}
              placeholder="Height cm"
            />
            <input
              value={profile.weightKg ?? ""}
              onChange={(event) => setProfile({ ...profile, weightKg: Number(event.target.value) || null })}
              placeholder="Weight kg"
            />
            <select
              value={profile.goal ?? "MAINTENANCE"}
              onChange={(event) => setProfile({ ...profile, goal: event.target.value })}
            >
              <option value="FAT_LOSS">Fat loss</option>
              <option value="MUSCLE_GAIN">Muscle gain</option>
              <option value="MAINTENANCE">Maintenance</option>
            </select>
            <select
              value={profile.activityLevel ?? "moderate"}
              onChange={(event) => setProfile({ ...profile, activityLevel: event.target.value })}
            >
              <option value="sedentary">Sedentary</option>
              <option value="light">Light</option>
              <option value="moderate">Moderate</option>
              <option value="active">Active</option>
              <option value="athlete">Athlete</option>
            </select>
            <div className="calorie-card">
              <div>
                <span className="muted-copy">Recommended calories</span>
                <strong>{recommendedCalories ?? "-"}</strong>
              </div>
              <button
                className="ghost"
                onClick={() => {
                  if (recommendedCalories) {
                    setProfile({ ...profile, dailyCalories: recommendedCalories });
                  }
                }}
                type="button"
              >
                Use recommended
              </button>
            </div>
            <input
              value={profile.dailyCalories ?? ""}
              onChange={(event) => setProfile({ ...profile, dailyCalories: Number(event.target.value) || null })}
              placeholder="Daily calories"
            />
            <button
              onClick={async () => {
                try {
                  const result = await api.updateProfile(token, sanitizeProfilePayload(profile));
                  setProfile(result.user);
                  await loadUserData(token);
                  setToast({ tone: "success", message: "Profile updated successfully." });
                } catch (error) {
                  setToast({
                    tone: "error",
                    message: error instanceof Error ? error.message : "Profile update failed."
                  });
                }
              }}
              type="button"
            >
              Save profile
            </button>
          </section>
        ) : null}

        {message ? <div className="notice">{message}</div> : null}
      </main>

      {toast ? (
        <div className={`toast toast-${toast.tone}`}>
          <span className="toast-dot" />
          <span>{toast.message}</span>
        </div>
      ) : null}
    </div>
  );
};
