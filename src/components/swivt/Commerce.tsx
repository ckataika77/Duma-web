"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { MenuDish, ModifierChoice, Quote } from "@/lib/types";
import { useApi } from "./live/kit";
import { useStored } from "./stored";

/** Where food is delivered. The API needs a point to price a delivery. */
export type Address = { label: string; address: string; lat: number; lng: number };

/** The branch a dish comes from. A cart holds one branch's food. */
export type Source = { slug: string; name: string; branchId: number };
export type Dish = { item: MenuDish; groups: ModifierChoice[]; from: Source };
export type CartLine = {
  id: string;
  name: string;
  from: Source;
  image: string | null;
  price: number;
  quantity: number;
  options: string;
  instructions: string;
};

const noAddresses: { list: Address[]; chosen: number } = { list: [], chosen: 0 };
const noSaved: string[] = [];

function useCommerceState() {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [saved, setSaved] = useStored("duma.saved", noSaved);
  const [search, setSearch] = useState("");
  const [dish, setDish] = useState<Dish | null>(null);
  const [places, setPlaces] = useStored("duma.addresses", noAddresses);
  const address: Address | null = places.list[places.chosen] ?? places.list[0] ?? null;
  const near = address ? `lat=${address.lat.toFixed(6)}&lng=${address.lng.toFixed(6)}` : "";
  const from = lines[0]?.from ?? null;
  const quote = useApi<Quote>(
    from && near
      ? `catalog/restaurants/${from.slug}/branches/${from.branchId}/delivery-quote?${near}`
      : null,
  );
  return {
    lines,
    /** The branch the cart is from, if anything is in it. */
    from,
    quote,
    saved,
    search,
    dish,
    subtotal: lines.reduce((sum, line) => sum + line.price * line.quantity, 0),
    addresses: places.list,
    /** Null until the customer has added one. */
    address,
    /** The delivery point as catalogue query parameters, or empty without an address. */
    near,
    /** Saves the list and delivers to the one at `chosen`. */
    setAddresses: (list: Address[], chosen: number) => setPlaces({ list, chosen }),
    setSearch,
    setDish,
    toggleSaved: (slug: string) =>
      setSaved(saved.includes(slug) ? saved.filter((value) => value !== slug) : [...saved, slug]),
    quantity: (id: string, quantity: number) =>
      setLines((current) =>
        current
          .map((line) => (line.id === id ? { ...line, quantity } : line))
          .filter((line) => line.quantity > 0),
      ),
    add: (line: Omit<CartLine, "id">) =>
      setLines((current) => [...current, { ...line, id: crypto.randomUUID() }]),
    clear: () => setLines([]),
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
