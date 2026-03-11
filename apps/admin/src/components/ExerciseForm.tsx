import { useState } from "react";

import type { ExerciseInput, UploadedAsset } from "../types";

type ExerciseFormProps = {
  onSubmit: (payload: ExerciseInput) => Promise<void>;
  onUploadAsset: (file: File) => Promise<UploadedAsset>;
};

const initialState: ExerciseInput = {
  name: "",
  muscleGroup: "",
  difficulty: "",
  equipment: "",
  videoUrl: "",
  instructions: []
};

export const ExerciseForm = ({ onSubmit, onUploadAsset }: ExerciseFormProps) => {
  const [form, setForm] = useState<ExerciseInput>(initialState);
  const [uploadStatus, setUploadStatus] = useState("");

  return (
    <form
      className="panel form-panel"
      onSubmit={async (event) => {
        event.preventDefault();
        await onSubmit({
          ...form,
          instructions: form.instructions.filter(Boolean)
        });
        setForm(initialState);
        setUploadStatus("");
      }}
    >
      <div className="section-header">
        <div>
          <p className="eyebrow">Exercises</p>
          <h3>Create exercise content</h3>
        </div>
        <span className="muted">{uploadStatus || "Ready"}</span>
      </div>

      <div className="form-grid">
        <input placeholder="Exercise name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
        <input placeholder="Muscle group" value={form.muscleGroup} onChange={(event) => setForm({ ...form, muscleGroup: event.target.value })} />
        <input placeholder="Difficulty" value={form.difficulty} onChange={(event) => setForm({ ...form, difficulty: event.target.value })} />
        <input placeholder="Equipment" value={form.equipment} onChange={(event) => setForm({ ...form, equipment: event.target.value })} />
        <input placeholder="Video URL" value={form.videoUrl} onChange={(event) => setForm({ ...form, videoUrl: event.target.value })} />
      </div>

      <label className="upload-card">
        <span>Exercise video</span>
        <div className="upload-meta">
          <span className="upload-action">{form.videoUrl ? "Attached" : "Choose file"}</span>
          <small>{form.videoUrl ? "Video selected" : "MP4, MOV"}</small>
        </div>
        <input
          accept="video/*"
          onChange={async (event) => {
            const file = event.target.files?.[0];

            if (!file) {
              return;
            }

            setUploadStatus(`Uploading ${file.name}...`);
            const uploaded = await onUploadAsset(file);
            setForm((current) => ({ ...current, videoUrl: uploaded.url }));
            setUploadStatus(`${file.name} ready.`);
          }}
          type="file"
        />
      </label>

      <textarea
        placeholder="Instructions (one per line)"
        value={form.instructions.join("\n")}
        onChange={(event) => setForm({ ...form, instructions: event.target.value.split("\n") })}
      />
      <button className="primary-button" type="submit">
        Save Exercise
      </button>
    </form>
  );
};
