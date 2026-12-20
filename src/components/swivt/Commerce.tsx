"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useCart, type Dish } from "./cart";
import { useSession } from "./live/Session";
import { usePlaces } from "./places";
import { useStored } from "./stored";

const noSaved: string[] = [];

function useCommerceState() {
  const { user, openAuth } = useSession();
  const [stored, setSaved] = useStored(`duma.saved.${user?.id}`, noSaved);
  const saved = user ? stored : noSaved;
  const [search, setSearch] = useState("");
  const [dish, setDish] = useState<Dish | null>(null);
  const places = usePlaces(user);
  const { address } = places;
  const near = address ? `lat=${address.lat.toFixed(6)}&lng=${address.lng.toFixed(6)}` : "";
  const cart = useCart(user?.id, typeof address?.id === "number" ? address.id : null, near);
  return {
    cart,
    places,
    /** Null until the customer has added one. */
    address,
    /** The delivery point as catalogue query parameters, or empty without an address. */
    near,
    saved,
    search,
    dish,
    setSearch,
    setDish,
    /** Asks for sign-in first when nobody is. */
    toggleSaved: (slug: string) => {
      if (!user) return openAuth("login");
      setSaved(saved.includes(slug) ? saved.filter((value) => value !== slug) : [...saved, slug]);
    },
  };
}
const CommerceContext = createContext<ReturnType<typeof useCommerceState> | null>(null);
export function CommerceProvider({ children }: { children: ReactNode }) {
  const state = useCommerceState();
  return <CommerceContext.Provider value={state}>{children}</CommerceContext.Provider>;
}
export function useCommerce() {
  const state = useContext(CommerceContext);
  if (!state) throw new Error("CommerceProvider is required");
  return state;
}
