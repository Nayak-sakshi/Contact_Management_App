import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, decodeToken, setToken, setUnauthorizedHandler, type SessionUser } from "./api";

const STORAGE_KEY = "ledger.token";

interface Session {
  token: string;
  user: SessionUser;
  exp: number; // seconds since epoch
}

interface AuthContextValue {
  session: Session | null;
  login: (email: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: (reason?: "expired") => void;
  expiredNotice: boolean;
  clearExpiredNotice: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readStored(): Session | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const decoded = decodeToken(raw);
    if (!decoded || decoded.exp * 1000 <= Date.now()) return null;
    return { token: raw, ...decoded };
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => {
    const s = readStored();
    setToken(s?.token ?? null);
    return s;
  });
  const [expiredNotice, setExpiredNotice] = useState(false);

  const logout = useCallback((reason?: "expired") => {
    setToken(null);
    setSession(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* storage unavailable */
    }
    if (reason === "expired") setExpiredNotice(true);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { accessToken } = await api.login(email, password);
    const decoded = decodeToken(accessToken);
    if (!decoded) throw new Error("The server returned an unreadable token.");
    setToken(accessToken);
    try {
      localStorage.setItem(STORAGE_KEY, accessToken);
    } catch {
      /* storage unavailable */
    }
    setExpiredNotice(false);
    setSession({ token: accessToken, ...decoded });
  }, []);

  const register = useCallback(
    async (username: string, email: string, password: string) => {
      await api.register(username, email, password);
      await login(email, password);
    },
    [login]
  );

  // Backend tokens live 15 minutes: sign out exactly when the token expires.
  useEffect(() => {
    if (!session) return;
    const ms = session.exp * 1000 - Date.now();
    const t = window.setTimeout(() => logout("expired"), Math.max(ms, 0));
    return () => window.clearTimeout(t);
  }, [session, logout]);

  useEffect(() => {
    setUnauthorizedHandler(() => logout("expired"));
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const value = useMemo(
    () => ({
      session,
      login,
      register,
      logout,
      expiredNotice,
      clearExpiredNotice: () => setExpiredNotice(false),
    }),
    [session, login, register, logout, expiredNotice]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
