import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { createApiClient } from "./api.js";
const Auth = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null),
    [loading, setLoading] = useState(true);
  const client = useMemo(
    () => createApiClient({ onUnauthorized: () => setUser(null) }),
    [],
  );
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await client.refreshCsrf();
        const me = await client.request("/api/account/me");
        await client.refreshCsrf();
        if (active) setUser(me);
      } catch {
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
      client.clear();
    };
  }, [client]);
  const login = useCallback(
    async (credentials) => {
      await client.refreshCsrf();
      await client.request("/api/account/login", "POST", credentials, {
        anonymous: true,
      });
      const me = await client.request("/api/account/me");
      await client.refreshCsrf();
      setUser(me);
    },
    [client],
  );
  const logout = useCallback(async () => {
    await client.request("/api/account/logout", "POST", {});
    client.clear();
    setUser(null);
  }, [client]);
  const value = useMemo(
    () => ({ user, loading, login, logout, request: client.request }),
    [user, loading, login, logout, client],
  );
  return <Auth.Provider value={value}>{children}</Auth.Provider>;
}
export const useAuth = () => useContext(Auth);
