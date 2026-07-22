"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { ApiError, api, tokenStore, type User } from "./api";

type AuthState = {
  user: User | null;
  isLoading: boolean;
  /** Throws ApiError on failure (e.g. wrong password). */
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name?: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthState | undefined>(undefined);

type TokenResponse = { access_token: string; token_type: string };

// When NEXT_PUBLIC_DEMO=1 the app runs without a backend — a demo reader is
// signed in automatically so the UI can be browsed. Flip it off in .env.local
// (or delete it) to wire the real backend.
const DEMO = process.env.NEXT_PUBLIC_DEMO === "1";
const DEMO_USER: User = { id: "demo", email: "reader@bookbeacon.app", name: "Reader" };

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(DEMO ? DEMO_USER : null);
  const [isLoading, setIsLoading] = useState(!DEMO);

  // On mount: if we have a token, validate it by fetching /auth/me.
  useEffect(() => {
    if (DEMO) return;
    const token = tokenStore.get();
    if (!token) {
      setIsLoading(false);
      return;
    }
    api
      .get<User>("/auth/me")
      .then(setUser)
      .catch(() => tokenStore.clear())
      .finally(() => setIsLoading(false));
  }, []);

  const completeAuth = useCallback(async (token: string) => {
    tokenStore.set(token);
    const me = await api.get<User>("/auth/me");
    setUser(me);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      if (DEMO) {
        setUser({ ...DEMO_USER, email });
        return;
      }
      const res = await api.postForm<TokenResponse>("/auth/login", {
        username: email,
        password,
      });
      await completeAuth(res.access_token);
    },
    [completeAuth],
  );

  const register = useCallback(
    async (email: string, password: string, name?: string) => {
      if (DEMO) {
        setUser({ ...DEMO_USER, email, name: name || DEMO_USER.name });
        return;
      }
      const res = await api.post<TokenResponse>("/auth/register", {
        email,
        password,
        name,
      });
      await completeAuth(res.access_token);
    },
    [completeAuth],
  );

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(DEMO ? DEMO_USER : null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

export { ApiError };
