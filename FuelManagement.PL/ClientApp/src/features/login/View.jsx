import { memo, useEffect, useRef } from "react";
import { usePreferences } from "../../preferences.jsx";
import { Brand, Controls } from "../../ui.jsx";
import { startParticles } from "./particles.js";
const Particles = memo(function Particles() {
  const canvas = useRef(null);
  useEffect(() => startParticles(canvas.current), []);
  return <canvas id="particles" ref={canvas} aria-hidden="true" />;
});
const LoginView = memo(function LoginView({ onSubmit, error, busy }) {
  const { t } = usePreferences();
  return (
    <section id="login" className="login-layout">
      <Particles />
      <div className="login-controls">
        <Controls login />
      </div>
      <div className="login-story">
        <Brand />
        <div>
          <p className="eyebrow">{t("EVERY LITER. ACCOUNTED FOR.")}</p>
          <h1>
            {t("A clearer view")}
            <br />
            {t("of your fuel.")}
          </h1>
          <p>
            {t("Tank monitoring, controlled access and dispensing records.")}
            <br />
            {t("One place to manage your operation.")}
          </p>
        </div>
        <small>{t("CONNECTED FUEL OPERATIONS")}</small>
      </div>
      <div className="login-panel">
        <form id="login-form" onSubmit={onSubmit}>
          <Brand signature />
          <h2>{t("Welcome Back")}</h2>
          <p className="muted">
            {t("Enter your credentials to access your account.")}
          </p>
          <label>
            {t("Email address")}
            <input
              type="email"
              name="email"
              required
              autoComplete="username"
              placeholder="you@company.com"
            />
          </label>
          <label>
            {t("Password")}
            <input
              type="password"
              name="password"
              required
              autoComplete="current-password"
              placeholder={t("Enter your password")}
            />
          </label>
          <button type="submit" disabled={busy}>
            {t("Sign in")} <span>→</span>
          </button>
          <p id="login-error" role="alert">
            {t(error)}
          </p>
        </form>
      </div>
    </section>
  );
});

export default LoginView;
