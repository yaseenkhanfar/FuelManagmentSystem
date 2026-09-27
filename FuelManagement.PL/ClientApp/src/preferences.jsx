import {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
} from "react";
import { translations } from "./translations.js";
const Preferences = createContext(null);
const Theme = createContext(null);
const read = (key, fallback) => {
  try {
    return localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
};
const save = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {}
};
export function PreferencesProvider({ children }) {
  const [language, setLanguage] = useState(() =>
    read("yakh-language", "ar") === "en" ? "en" : "ar",
  );
  const [theme, setTheme] = useState(() => read("fluenta-theme", null));
  const [systemDark, setSystemDark] = useState(
    () => matchMedia("(prefers-color-scheme: dark)").matches,
  );
  const dark = theme === "dark" || (theme !== "light" && systemDark);
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const changed = () => setSystemDark(media.matches);
    const storage = (e) => {
      if (e.key === "fluenta-theme" || e.key === null) setTheme(e.newValue);
    };
    media.addEventListener("change", changed);
    window.addEventListener("storage", storage);
    return () => {
      media.removeEventListener("change", changed);
      window.removeEventListener("storage", storage);
    };
  }, []);
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  }, [language]);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document.querySelector('meta[name="theme-color"]').content = dark
      ? "#141b22"
      : "#f4f5f3";
  }, [dark]);
  const toggleLanguage = useCallback(
    () =>
      setLanguage((old) => {
        const next = old === "ar" ? "en" : "ar";
        save("yakh-language", next);
        return next;
      }),
    [],
  );
  const toggleTheme = useCallback(() => {
    const next = dark ? "light" : "dark";
    save("fluenta-theme", next);
    setTheme(next);
  }, [dark]);
  const value = useMemo(
    () => ({
      language,
      toggleLanguage,
      t: (text) => (language === "ar" ? translations[text] || text : text),
      number: (value) =>
        Number(value || 0).toLocaleString(language, {
          maximumFractionDigits: 2,
        }),
      date: (value) =>
        value
          ? new Date(
              /Z$|[+-]\d{2}:\d{2}$/.test(value) ? value : value + "Z",
            ).toLocaleString(language)
          : "—",
    }),
    [language, toggleLanguage],
  );
  const themeValue = useMemo(
    () => ({ dark, toggleTheme }),
    [dark, toggleTheme],
  );
  return (
    <Theme.Provider value={themeValue}>
      <Preferences.Provider value={value}>{children}</Preferences.Provider>
    </Theme.Provider>
  );
}
export const usePreferences = () => useContext(Preferences);
export const useTheme = () => useContext(Theme);
