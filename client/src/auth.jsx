import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, getToken, setToken } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [wallet, setWallet] = useState(null);
  const [loading, setLoading] = useState(Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) {
      setLoading(false);
      return;
    }
    let alive = true;
    api
      .get("/auth/me")
      .then((data) => {
        if (!alive) return;
        setUser(data.user);
        setWallet(data.wallet);
      })
      .catch(() => {
        setToken(null);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await api.post("/auth/login", { email, password });
    setToken(data.token);
    setUser(data.user);
    setWallet(data.wallet);
    return data;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await api.post("/auth/register", payload);
    setToken(data.token);
    setUser(data.user);
    setWallet(data.wallet);
    return data;
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setWallet(null);
  }, []);

  const refresh = useCallback(async () => {
    if (!getToken()) return null;
    try {
      const data = await api.get("/auth/me");
      setUser(data.user);
      setWallet(data.wallet);
      return data;
    } catch {
      return null;
    }
  }, []);

  const value = useMemo(
    () => ({ user, wallet, setWallet, loading, login, register, logout, refresh }),
    [user, wallet, loading, login, register, logout, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
