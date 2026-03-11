import { useState } from "react";

import { EyeIcon, EyeOffIcon } from "../components/Icons";

type LoginPageProps = {
  brandName: string;
  websiteTitle: string;
  tagline: string;
  logoUrl?: string;
  identifier: string;
  password: string;
  status: string;
  onIdentifierChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onConnect: () => Promise<void>;
};

export const LoginPage = ({
  brandName,
  websiteTitle,
  tagline,
  logoUrl,
  identifier,
  password,
  status,
  onIdentifierChange,
  onPasswordChange,
  onConnect
}: LoginPageProps) => {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <section className="login-shell">
      <div className="login-brand login-brand-centered">
        <div className="login-mark">
          {logoUrl ? <img alt={brandName} src={logoUrl} /> : <span>{brandName.slice(0, 2).toUpperCase()}</span>}
        </div>
        <h1>{brandName}</h1>
        {tagline ? <p className="muted">{tagline}</p> : null}
      </div>

      <div className="login-card panel">
        <h2>Sign in</h2>
        <div className="login-fields">
          <input
            className="token-input"
            onChange={(event) => onIdentifierChange(event.target.value)}
            placeholder="Email or user ID"
            value={identifier}
          />
          <div className="password-field">
            <input
              className="token-input"
              onChange={(event) => onPasswordChange(event.target.value)}
              placeholder="Password"
              type={showPassword ? "text" : "password"}
              value={password}
            />
            <button
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="password-toggle"
              onClick={() => setShowPassword((value) => !value)}
              type="button"
            >
              {showPassword ? <EyeOffIcon className="icon-sm" /> : <EyeIcon className="icon-sm" />}
            </button>
          </div>
        </div>
        <button className="primary-button login-button" onClick={() => void onConnect()} type="button">
          Enter Dashboard
        </button>
        <div className="login-status">{status}</div>
      </div>
    </section>
  );
};
