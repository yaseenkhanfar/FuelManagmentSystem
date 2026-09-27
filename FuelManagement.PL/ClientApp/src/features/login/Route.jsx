import { useCallback, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../auth.jsx";
import LoginView from "./View.jsx";
export default function LoginRoute() {
  const { user, login } = useAuth();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const submit = useCallback(
    async (e) => {
      e.preventDefault();
      const credentials = Object.fromEntries(new FormData(e.currentTarget));
      setError("");
      setBusy(true);
      try {
        await login(credentials);
      } catch (err) {
        if (err.name !== "AbortError") setError(err.message);
      } finally {
        setBusy(false);
      }
    },
    [login],
  );
  if (user)
    return (
      <Navigate
        to={user.roles.includes("SystemAdmin") ? "/companies" : "/overview"}
        replace
      />
    );
  return <LoginView onSubmit={submit} error={error} busy={busy} />;
}
