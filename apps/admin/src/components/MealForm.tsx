import { useState } from "react";
import type { ChangeEvent } from "react";

import type { MealInput, UploadedAsset } from "../types";

type MealFormProps = {
  onSubmit: (payload: MealInput) => Promise<void>;
  onUploadAsset: (file: File) => Promise<UploadedAsset>;
};

const initialState: MealInput = {
  name: "",
  slug: "",
  calories: 0,
  protein: 0,
  carbs: 0,
  fat: 0,
  cuisine: "",
  goalCategory: "MAINTENANCE",
  mealType: "LUNCH",
  photoUrl: "",
  videoUrl: "",
  ingredients: [],
  recipeSteps: []
};

const createSlug = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const MealForm = ({ onSubmit, onUploadAsset }: MealFormProps) => {
  const [form, setForm] = useState<MealInput>(initialState);
  const [uploadStatus, setUploadStatus] = useState("");

  const uploadAndSet =
    (field: "photoUrl" | "videoUrl") =>
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];

      if (!file) {
        return;
      }

      setUploadStatus(`Uploading ${file.name}...`);
      const uploaded = await onUploadAsset(file);
      setForm((current) => ({ ...current, [field]: uploaded.url }));
      setUploadStatus(`${file.name} ready.`);
    };

  return (
    <form
      className="panel form-panel"
      onSubmit={async (event) => {
        event.preventDefault();
        await onSubmit({
          ...form,
          ingredients: form.ingredients.filter(Boolean),
          recipeSteps: form.recipeSteps.filter(Boolean)
        });
        setForm(initialState);
        setUploadStatus("");
      }}
    >
      <div className="section-header">
        <div>
          <p className="eyebrow">Meals</p>
          <h3>Create meal content</h3>
        </div>
        <span className="muted">{uploadStatus || "Ready"}</span>
      </div>

      <div className="form-grid">
        <input placeholder="Meal name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
        <input
          placeholder="Slug"
          value={form.slug}
          onChange={(event) => setForm({ ...form, slug: createSlug(event.target.value) })}
        />
        <input placeholder="Calories" type="number" value={form.calories} onChange={(event) => setForm({ ...form, calories: Number(event.target.value) })} />
        <input placeholder="Protein" type="number" value={form.protein} onChange={(event) => setForm({ ...form, protein: Number(event.target.value) })} />
        <input placeholder="Carbs" type="number" value={form.carbs} onChange={(event) => setForm({ ...form, carbs: Number(event.target.value) })} />
        <input placeholder="Fat" type="number" value={form.fat} onChange={(event) => setForm({ ...form, fat: Number(event.target.value) })} />
        <input placeholder="Cuisine" value={form.cuisine} onChange={(event) => setForm({ ...form, cuisine: event.target.value })} />
        <select
          value={form.goalCategory}
          onChange={(event) => setForm({ ...form, goalCategory: event.target.value as MealInput["goalCategory"] })}
        >
          <option value="MAINTENANCE">Maintenance</option>
          <option value="FAT_LOSS">Fat Loss</option>
          <option value="MUSCLE_GAIN">Muscle Gain</option>
        </select>
        <select
          value={form.mealType}
          onChange={(event) => setForm({ ...form, mealType: event.target.value as MealInput["mealType"] })}
        >
          <option value="BREAKFAST">Breakfast</option>
          <option value="LUNCH">Lunch</option>
          <option value="DINNER">Dinner</option>
          <option value="SNACK">Snack</option>
        </select>
        <input placeholder="Photo URL" value={form.photoUrl} onChange={(event) => setForm({ ...form, photoUrl: event.target.value })} />
        <input placeholder="Video URL" value={form.videoUrl} onChange={(event) => setForm({ ...form, videoUrl: event.target.value })} />
      </div>

      <div className="upload-grid">
        <label className="upload-card">
          <span>Meal image</span>
          <div className="upload-meta">
            <span className="upload-action">{form.photoUrl ? "Attached" : "Choose file"}</span>
            <small>{form.photoUrl ? "Image selected" : "PNG, JPG"}</small>
          </div>
          <input accept="image/*" onChange={uploadAndSet("photoUrl")} type="file" />
        </label>
        <label className="upload-card">
          <span>Meal video</span>
          <div className="upload-meta">
            <span className="upload-action">{form.videoUrl ? "Attached" : "Choose file"}</span>
            <small>{form.videoUrl ? "Video selected" : "MP4, MOV"}</small>
          </div>
          <input accept="video/*" onChange={uploadAndSet("videoUrl")} type="file" />
        </label>
      </div>

      <textarea
        placeholder="Ingredients (one per line)"
        value={form.ingredients.join("\n")}
        onChange={(event) => setForm({ ...form, ingredients: event.target.value.split("\n") })}
      />
      <textarea
        placeholder="Recipe steps (one per line)"
        value={form.recipeSteps.join("\n")}
        onChange={(event) => setForm({ ...form, recipeSteps: event.target.value.split("\n") })}
      />
      <button className="primary-button" type="submit">
        Save Meal
      </button>
    </form>
  );
};
