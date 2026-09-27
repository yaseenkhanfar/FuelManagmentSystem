import { memo, useEffect, useRef, useState } from "react";
import { usePreferences, useTheme } from "./preferences.jsx";
export const Brand = memo(function Brand({ signature = false }) {
  return (
    <div
      className={signature ? "login-signature" : "brand"}
      aria-label={signature ? undefined : "FLUENTA"}
      aria-hidden={signature ? true : undefined}
    >
      <span className="brand-mark" aria-hidden="true">
        <img src="/images/fluenta-logo.png" alt="" width="1254" height="1254" />
      </span>
      {!signature && <span className="brand-name">FLUENTA</span>}
    </div>
  );
});
export const Controls = memo(function Controls({ login = false }) {
  const { language, toggleLanguage } = usePreferences();
  const { dark, toggleTheme } = useTheme();
  const label =
    language === "ar"
      ? dark
        ? "الوضع الفاتح"
        : "الوضع الداكن"
      : dark
        ? "Light mode"
        : "Dark mode";
  return (
    <>
      <button
        className="secondary theme-toggle"
        data-theme-toggle
        type="button"
        onClick={toggleTheme}
        aria-label={label}
        title={label}
      >
        {dark ? "☀" : "☾"} {label}
      </button>
      <button
        className="secondary"
        id={login ? "language-toggle" : "workspace-language"}
        type="button"
        lang={language === "ar" ? "en" : "ar"}
        onClick={toggleLanguage}
      >
        {language === "ar" ? "English" : "العربية"}
      </button>
    </>
  );
});
export const Table = memo(function Table({ headers, rows }) {
  const { t } = usePreferences();
  return rows.length ? (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h || "actions"}>{t(h)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              {row.cells.map((cell, i) => (
                <td key={headers[i] || "actions"}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <div className="empty">
      {t("No records yet. Your data will appear here.")}
    </div>
  );
});
export const Badge = memo(function Badge({ active }) {
  const { t } = usePreferences();
  return (
    <span className={`badge ${active ? "" : "warn"}`}>
      {t(active ? "Active" : "Disabled")}
    </span>
  );
});
export const TankCard = memo(function TankCard({ tank }) {
  const { t, number, date } = usePreferences();
  const timestamp = tank.lastReadingAt
    ? new Date(
        /Z$|[+-]\d{2}:\d{2}$/.test(tank.lastReadingAt)
          ? tank.lastReadingAt
          : tank.lastReadingAt + "Z",
      ).getTime()
    : NaN;
  const fresh =
    tank.sensorValid &&
    Number.isFinite(timestamp) &&
    Date.now() - timestamp < 20000;
  const level = Math.max(0, Math.min(100, Number(tank.levelPercentage) || 0)),
    critical = level <= 15;
  const status = !tank.isEnabled
    ? "Disabled"
    : !fresh
      ? "Stale / sensor fault"
      : critical
        ? "CRITICAL — SCHEDULE REFILL"
        : "Level normal";
  return (
    <article className="card tank-card">
      <div className="tank-heading">
        <h3>{tank.name}</h3>
      </div>
      <div className="tank-body">
        <div
          className={`tank-visual ${critical ? "critical" : ""}`}
          role="img"
          aria-label={`${tank.name}: ${fresh ? number(level) + "%" : t("Stale / sensor fault")}`}
        >
          <div className="tank-fill" style={{ height: `${level}%` }} />
        </div>
        <div className="tank-details">
          <div className="tank-percent">{number(level)}%</div>
          <div className="tank-quantity">
            {number(tank.quantity)} {t("L remaining of")}{" "}
            {number(tank.capacity)} {t("L capacity")}
          </div>
          <span
            className={`badge ${!fresh || !tank.isEnabled ? "warn" : critical ? "danger" : ""}`}
          >
            {t(status)}
          </span>
          <div className="tank-meta">
            {t("Last reading")} · {date(tank.lastReadingAt)}
          </div>
        </div>
      </div>
    </article>
  );
});
export const Page = memo(function Page({
  section,
  description,
  onAdd,
  notice,
  children,
}) {
  const { t } = usePreferences();
  return (
    <div className="content">
      <div className="page-title">
        <div>
          <p className="eyebrow">{t("OPERATIONS CONSOLE")}</p>
          <h1 id="page-title">{t(section)}</h1>
          <p id="page-description">{t(description)}</p>
        </div>
        {onAdd && (
          <button id="add" onClick={onAdd}>
            {t(section === "Companies" ? "Create company" : "+ Add new")}
          </button>
        )}
      </div>
      <p id="notice" role="status">
        {t(notice)}
      </p>
      <div id="page">{children}</div>
    </div>
  );
});
export function Editor({ config, onClose, onSave }) {
  const { t } = usePreferences();
  const ref = useRef(null);
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    ref.current.showModal();
  }, []);
  async function submit(e) {
    e.preventDefault();
    const data = {};
    for (const input of e.currentTarget.querySelectorAll("input"))
      data[input.name] =
        input.type === "checkbox"
          ? input.checked
          : input.type === "number"
            ? Number(input.value)
            : input.value;
    setBusy(true);
    setError("");
    try {
      await onSave(data);
    } catch (err) {
      if (err.name !== "AbortError") setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog id="editor" ref={ref} onCancel={onClose}>
      <form id="edit-form" onSubmit={submit}>
        <div className="dialog-heading">
          <h2 id="editor-title">{t(config.title)}</h2>
          <button
            type="button"
            className="secondary"
            id="close-editor"
            onClick={onClose}
          >
            {t("Close")}
          </button>
        </div>
        <div id="fields">
          {config.fields.map(
            ([name, label, type = "text", value = "", required = true]) => (
              <label key={name}>
                {t(label)}
                <input
                  name={name}
                  type={type}
                  defaultChecked={
                    type === "checkbox" ? Boolean(value) : undefined
                  }
                  defaultValue={type === "checkbox" ? undefined : value}
                  required={required && type !== "checkbox"}
                  step={type === "number" ? "any" : undefined}
                  min={type === "number" ? "0" : undefined}
                  minLength={type === "password" ? 12 : undefined}
                  autoComplete={
                    type === "password" ? "new-password" : undefined
                  }
                />
              </label>
            ),
          )}
        </div>
        <p id="editor-error" role="alert">
          {t(error)}
        </p>
        <button type="submit" disabled={busy}>
          {t("Save changes")}
        </button>
      </form>
    </dialog>
  );
}
