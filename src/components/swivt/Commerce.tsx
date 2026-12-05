"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

export type Dish = { name: string; place: string; price: number; image: string };
export type Restaurant = {
  name: string;
  cuisine: string;
  rating: string;
  time: string;
  fee: string;
  image: string;
  tag: string;
};
export type CartLine = Dish & {
  id: string;
  quantity: number;
  options: string;
  instructions: string;
};
function useCommerceState() {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [saved, setSaved] = useState<string[]>([]);
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [search, setSearch] = useState("");
  const [dish, setDish] = useState<Dish | null>(null);
  const [discountCode, setDiscountCode] = useState("");
  const [lastOrder, setLastOrder] = useState<{
    lines: CartLine[];
    total: number;
    restaurant: string;
    address: string;
  } | null>(null);
  const [location, setLocation] = useState("Mwayi Avenue, Area 10 · Lilongwe");
  const [addresses, setAddresses] = useState([
    { label: "Home", address: "Mwayi Avenue, Area 10 · Lilongwe" },
    { label: "Work", address: "Capital Hill, City Centre · Lilongwe" },
  ]);
  const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
  const discount =
    discountCode === "SWIVTLUNCH"
      ? Math.round(subtotal * 0.2)
      : discountCode === "WELCOME5"
        ? Math.min(5000, subtotal)
        : discountCode === "REWARD2500"
          ? Math.min(2500, subtotal)
          : 0;
  const fees: Record<string, number> = {
    "Basil & Bloom": 1500,
    "Kaya Kitchen": 1200,
    "Copper Pot": 0,
    "The Grain Table": 1000,
  };
  const deliveryFee = discountCode === "FREEWEEKEND" ? 0 : (fees[lines[0]?.place] ?? 1500);
  const total = subtotal + deliveryFee + 500 - discount;
  return {
    lines,
    saved,
    restaurant,
    search,
    dish,
    discountCode,
    lastOrder,
    subtotal,
    discount,
    deliveryFee,
    total,
    location,
    setLocation,
    addresses,
    setAddresses,
    setRestaurant,
    setSearch,
    setDish,
    setDiscountCode,
    placeOrder: () => {
      if (!lines.length) return;
      setLastOrder({ lines: [...lines], total, restaurant: lines[0].place, address: location });
      setLines([]);
      setDiscountCode("");
    },
    toggleSaved: (name: string) =>
      setSaved((current) =>
        current.includes(name) ? current.filter((value) => value !== name) : [...current, name],
      ),
    quantity: (id: string, quantity: number) =>
      setLines((current) =>
        current
          .map((line) => (line.id === id ? { ...line, quantity } : line))
          .filter((line) => line.quantity > 0),
      ),
    add: (item: Dish, quantity: number, options: string, instructions: string) =>
      setLines((current) => [
        ...current,
        { ...item, id: crypto.randomUUID(), quantity, options, instructions },
      ]),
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
