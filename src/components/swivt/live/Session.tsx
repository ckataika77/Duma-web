"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api, ApiError, SESSION_ENDED } from "@/lib/api";
import type { User } from "@/lib/types";

export type AuthScreen = "login" | "register" | "forgot";

function useSessionState() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [problem, setProblem] = useState<ApiError | null>(null);
  const [auth, setAuth] = useState<AuthScreen | null>(null);

  /** Reads who is signed in. */
  const refresh = useCallback(async () => {
    try {
      const me = await api<User>("GET", "me");
      setUser(me.data);
      setProblem(null);
    } catch (error) {
      const signedOut = error instanceof ApiError && error.status === 401;
      if (signedOut) setUser(null);
      setProblem(signedOut ? null : error instanceof ApiError ? error : new ApiError("Something went wrong.", 0));
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    // Asks the API who is signed in; state is only set once it has answered.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const ended = () => {
      setUser(null);
      setAuth("login");
    };
    window.addEventListener(SESSION_ENDED, ended);
    return () => window.removeEventListener(SESSION_ENDED, ended);
  }, []);

  return {
    user,
    ready,
    problem,
    refresh,
    auth,
    openAuth: setAuth,
    signOut: async () => {
      await api("POST", "spa/auth/logout");
      setUser(null);
    },
  };
}

const SessionContext = createContext<ReturnType<typeof useSessionState> | null>(null);
export function SessionProvider({ children }: { children: ReactNode }) {
  const session = useSessionState();
  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}
export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error("SessionProvider is required");
  return session;
}
