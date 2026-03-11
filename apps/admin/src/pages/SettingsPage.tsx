import { useEffect, useMemo, useState } from "react";

import { API_URL } from "../lib/api";
import type { AppSettingInput, UploadedAsset } from "../types";

type SettingsPageProps = {
  settings: AppSettingInput[];
  onSave: (items: AppSettingInput[]) => Promise<void>;
  onUploadAsset: (file: File) => Promise<UploadedAsset>;
};

const sectionMeta: Record<string, { title: string; description: string }> = {
  BRANDING: {
    title: "Branding",
    description: ""
  },
  GENERAL: {
    title: "General",
    description: ""
  },
  AI: {
    title: "Gemini",
    description: ""
  },
  PAYMENTS: {
    title: "Razorpay",
    description: ""
  },
  NOTIFICATIONS: {
    title: "Notifications",
    description: ""
  }
};

export const SettingsPage = ({
  settings,
  onSave,
  onUploadAsset
}: SettingsPageProps) => {
  const [drafts, setDrafts] = useState<AppSettingInput[]>(settings);
  const [uploadStatus, setUploadStatus] = useState("");

  useEffect(() => {
    setDrafts(settings);
  }, [settings]);

  const grouped = useMemo(() => {
    return drafts.reduce<Record<string, AppSettingInput[]>>((accumulator, item) => {
      accumulator[item.category] = [...(accumulator[item.category] ?? []), item];
      return accumulator;
    }, {});
  }, [drafts]);

  const updateField = (key: string, value: string) => {
    setDrafts((current) => current.map((item) => (item.key === key ? { ...item, value } : item)));
  };

  const resolveAssetUrl = (value: string) => {
    if (!value) {
      return "";
    }

    if (value.startsWith("http://") || value.startsWith("https://")) {
      return value;
    }

    return `${API_URL}${value.startsWith("/") ? value : `/${value}`}`;
  };

  return (
    <section className="stack">
      <div className="settings-list">
        {Object.entries(sectionMeta).map(([category, meta]) => {
          const items = grouped[category] ?? [];

          if (!items.length) {
            return null;
          }

          return (
            <section className="panel settings-panel" key={category}>
              <div className="section-header">
                <div>
                  <p className="eyebrow">{category}</p>
                  <h3>{meta.title}</h3>
                  {meta.description ? <p className="muted">{meta.description}</p> : null}
                </div>
              </div>
              <div className="settings-stack">
                {items.map((item) => {
                  if (item.key === "logo_url") {
                    return (
                      <div key={item.key}>
                        <label className="settings-field">
                          <span>brand logo</span>
                        </label>
                        <div className="logo-upload-shell">
                          {item.value ? (
                            <div className="logo-upload-preview">
                              <img alt="Brand logo" src={resolveAssetUrl(item.value)} />
                            </div>
                          ) : null}
                          <label className="upload-card settings-upload-card">
                            <span>Upload logo</span>
                            <div className="upload-meta">
                              <span className="upload-action">{item.value ? "Replace logo" : "Choose file"}</span>
                              <small>{uploadStatus || (item.value ? "Logo attached" : "PNG, JPG, SVG")}</small>
                            </div>
                            <input
                              accept="image/*"
                              onChange={async (event) => {
                                const file = event.target.files?.[0];

                                if (!file) {
                                  return;
                                }

                                setUploadStatus(`Uploading ${file.name}...`);
                                const uploaded = await onUploadAsset(file);
                                updateField("logo_url", uploaded.url);
                                setUploadStatus(`${file.name} ready.`);
                              }}
                              type="file"
                            />
                          </label>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={item.key}>
                      <label className="settings-field">
                        <span>{item.key.split("_").join(" ")}</span>
                        <input
                          type={item.key.includes("secret") || item.key.includes("key") ? "password" : "text"}
                          value={item.value}
                          onChange={(event) => updateField(item.key, event.target.value)}
                        />
                      </label>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <button className="primary-button settings-save" onClick={() => void onSave(drafts)} type="button">
        Save All Settings
      </button>
    </section>
  );
};
