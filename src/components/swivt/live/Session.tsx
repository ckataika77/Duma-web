"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api, ApiError } from "@/lib/api";
import type { Institution, Restaurant, User } from "@/lib/types";

export type AuthScreen = "login" | "register" | "forgot";
const CHOSEN = "duma.restaurant";

function useSessionState() {
  const [user, setUser] = useState<User | null>(null);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [ready, setReady] = useState(false);
  const [problem, setProblem] = useState<ApiError | null>(null);
  const [chosen, setChosen] = useState<number | null>(null);
  const [auth, setAuth] = useState<AuthScreen | null>(null);

  /** Reads who is signed in and the places they belong to. */
  const refresh = useCallback(async () => {
    try {
      const me = await api<User>("GET", "me");
      const [mine, work] = await Promise.all([
        api<Restaurant[]>("GET", "restaurants?per_page=100"),
        api<Institution[]>("GET", "institutions?per_page=100"),
      ]);
      setUser(me.data);
      setRestaurants(mine.data);
      setInstitutions(work.data);
      setChosen(Number(window.localStorage.getItem(CHOSEN)) || null);
      setProblem(null);
    } catch (error) {
      const signedOut = error instanceof ApiError && error.status === 401;
      if (signedOut) {
        setUser(null);
        setRestaurants([]);
        setInstitutions([]);
      }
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

  return {
    user,
    restaurants,
    institutions,
    ready,
    problem,
    refresh,
    /** The restaurant being worked on: the one chosen last, or the first. */
    restaurant: restaurants.find((item) => item.id === chosen) ?? restaurants[0] ?? null,
    institution: institutions[0] ?? null,
    choose: (id: number) => {
      window.localStorage.setItem(CHOSEN, String(id));
      setChosen(id);
    },
    auth,
    openAuth: setAuth,
    signOut: async () => {
      await api("POST", "spa/auth/logout");
      setUser(null);
      setRestaurants([]);
      setInstitutions([]);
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

/** What each restaurant role may do. The API decides; this only hides what it would refuse. */
const ABILITIES: Record<string, string[]> = {
  owner: ["profile", "branches", "staff", "menu", "pause", "sold_out"],
  manager: ["branches", "staff", "menu", "pause", "sold_out"],
  cashier: ["pause", "sold_out"],
  kitchen: ["sold_out"],
  dispatcher: [],
};
export type Ability = "profile" | "branches" | "staff" | "menu" | "pause" | "sold_out";
export const can = (restaurant: Restaurant, ability: Ability) =>
  restaurant.status === "active" &&
  (ABILITIES[restaurant.my_membership?.role ?? ""] ?? []).includes(ability);
