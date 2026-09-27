import { lazy, Suspense, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  HashRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { AuthProvider, useAuth } from "./auth.jsx";
import { PreferencesProvider, usePreferences } from "./preferences.jsx";
import { Brand, Controls } from "./ui.jsx";
const Login = lazy(() => import("./features/login/Route.jsx"));
const Companies = lazy(() => import("./features/companies/Route.jsx"));
const Overview = lazy(() => import("./features/overview/Route.jsx"));
const Tanks = lazy(() => import("./features/tanks/Route.jsx"));
const Transactions = lazy(() => import("./features/transactions/Route.jsx"));
const Users = lazy(() => import("./features/users/Route.jsx"));
const Devices = lazy(() => import("./features/devices/Route.jsx"));
function Protected() {
  const { user, loading } = useAuth();
  if (loading) return null;
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
function Home() {
  const { user } = useAuth();
  return (
    <Navigate
      to={user?.roles.includes("SystemAdmin") ? "/companies" : "/overview"}
      replace
    />
  );
}
function Workspace() {
  const { user, logout } = useAuth();
  const { t } = usePreferences();
  const location = useLocation(),
    navigate = useNavigate();
  const [error, setError] = useState("");
  const transactionFilters = useRef({});
  const system = user.roles.includes("SystemAdmin");
  const sections = system
    ? ["Companies"]
    : ["Overview", "Tanks", "Transactions", "Users", "Devices"];
  const section = sections.find(
    (s) => location.pathname === "/" + s.toLowerCase(),
  );
  if (!section) return <Home />;
  return (
    <div id="workspace" className={`workspace ${system ? "system-admin" : ""}`}>
      <aside>
        <Brand />
        <p className="nav-label">{t("WORKSPACE")}</p>
        <nav id="navigation">
          {sections.map((s) => (
            <button
              key={s}
              className={s === section ? "active" : ""}
              onClick={() => navigate("/" + s.toLowerCase())}
            >
              {t(s)}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          FLUENTA
          <br />
          <small>{t("Operations console")}</small>
        </div>
      </aside>
      <main>
        <header>
          <div className="breadcrumb">
            {t("Workspace")} <span>/</span>{" "}
            <span id="breadcrumb">{t(section)}</span>
          </div>
          <div className="account">
            <span id="account-name">{user.name}</span>
            <Controls />
            <button
              id="logout"
              className="secondary"
              onClick={() => logout().catch((e) => setError(e.message))}
            >
              {t("Sign out")}
            </button>
          </div>
        </header>
        {error && <p role="alert">{t(error)}</p>}
        <Suspense fallback={null}>
          <Outlet context={transactionFilters} />
        </Suspense>
      </main>
    </div>
  );
}
function App() {
  const { loading } = useAuth();
  if (loading) return null;
  return (
    <Suspense fallback={null}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<Protected />}>
          <Route element={<Workspace />}>
            <Route path="companies" element={<Companies />} />
            <Route path="overview" element={<Overview />} />
            <Route path="tanks" element={<Tanks />} />
            <Route path="transactions" element={<Transactions />} />
            <Route path="users" element={<Users />} />
            <Route path="devices" element={<Devices />} />
          </Route>
          <Route path="*" element={<Home />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
createRoot(document.getElementById("root")).render(
  <HashRouter>
    <AuthProvider>
      <PreferencesProvider>
        <App />
      </PreferencesProvider>
    </AuthProvider>
  </HashRouter>,
);
