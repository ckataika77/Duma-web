"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { CustomerAddress, User } from "@/lib/types";
import { useApi } from "./live/kit";
import { useStored } from "./stored";

/** Where food is delivered. The API needs a point to price a delivery. */
export type Address = {
  /** The account's number for it, or text while it is only in this browser. */
  id: number | string;
  label: string;
  /** Street and house. */
  address: string;
  area: string;
  city: string;
  landmark: string;
  instructions: string;
  lat: number;
  lng: number;
  isDefault: boolean;
};
export type AddressDraft = Omit<Address, "id" | "isDefault">;

/** An address on one line, without saying the same place twice. */
export const placeText = ({ address, area }: Address) =>
  address.includes(area) ? address : `${address}, ${area}`;

type Kept = { list: Address[]; chosen: number | string };
const nothing: Kept = { list: [], chosen: "" };

/** Addresses used to be kept as one line of text, with the place in the list as the choice. */
const upToDate = ({ list, chosen }: Kept): Kept => ({
  chosen: typeof chosen === "number" ? `old-${chosen}` : chosen,
  list: list.map((one, i) => {
    if (one.area) return one;
    const parts = one.address.split(", ");
    const city = parts.length > 1 ? parts[parts.length - 1] : "Lilongwe";
    return {
      ...one,
      id: `old-${i}`,
      address: parts.slice(0, Math.max(1, parts.length - 2)).join(", "),
      area: parts.length > 2 ? parts[parts.length - 2] : city,
      city,
      landmark: "",
      instructions: "",
      isDefault: false,
    };
  }),
});

const fromApi = (one: CustomerAddress): Address => ({
  id: one.id,
  label: one.label,
  address: one.address_line,
  area: one.area,
  city: one.city,
  landmark: one.landmark ?? "",
  instructions: one.delivery_instructions ?? "",
  lat: one.latitude,
  lng: one.longitude,
  isDefault: one.is_default,
});
const toApi = (one: AddressDraft) => ({
  label: one.label,
  address_line: one.address,
  area: one.area,
  city: one.city,
  landmark: one.landmark || null,
  delivery_instructions: one.instructions || null,
  latitude: Number(one.lat.toFixed(6)),
  longitude: Number(one.lng.toFixed(6)),
});

/** The account's addresses, or this browser's while nobody is signed in. */
export function usePlaces(user: User | null) {
  const [kept, keep] = useStored<Kept>("duma.addresses", nothing);
  const here = useMemo(() => upToDate(kept), [kept]);
  // Kept in full, so the page can start before the account has answered.
  const [last, setLast] = useStored<Address | null>(`duma.address.${user?.id}`, null);
  const { data, reload } = useApi<CustomerAddress[]>(user ? "me/addresses" : null);
  /** Just added, and shown until the list that has it arrives. */
  const [added, setAdded] = useState<{ user: number; address: Address } | null>(null);

  // What was added before signing in moves to the account.
  const moving = useRef(false);
  const userId = user?.id;
  useEffect(() => {
    if (!userId || !here.list.length || moving.current) return;
    moving.current = true;
    void (async () => {
      const left = [];
      for (const one of here.list) {
        try {
          const { data: saved } = await api<CustomerAddress>("POST", "me/addresses", toApi(one));
          if (one.id === here.chosen) setLast(fromApi(saved));
        } catch (error) {
          // Not sent: tried again next time. One the API turns down is dropped.
          if (!(error instanceof ApiError) || error.status !== 422) left.push(one);
        }
      }
      keep({ list: left, chosen: here.chosen });
      reload();
      // Left set after a failure, so an API that is down isn't asked over and over.
      moving.current = left.length > 0;
    })();
  }, [userId, here, keep, reload, setLast]);

  const list = useMemo(() => {
    if (!userId) return here.list;
    const known = data?.map(fromApi) ?? (last ? [last] : []);
    return added?.user === userId && !known.some((one) => one.id === added.address.id)
      ? [...known, added.address]
      : known;
  }, [userId, data, last, here, added]);
  const chosen = user ? last?.id : here.chosen;
  const address =
    list.find((one) => one.id === chosen) ?? list.find((one) => one.isDefault) ?? list[0] ?? null;

  const choose = useCallback(
    (one: Address) => (user ? setLast(one) : keep({ list: here.list, chosen: one.id })),
    [user, setLast, keep, here],
  );
  return {
    addresses: list,
    /** Null until the customer has added one. */
    address,
    choose,
    /** Adds an address, or changes the one with this id, and delivers there. */
    save: async (draft: AddressDraft, id?: Address["id"]) => {
      if (!user) {
        const before = here.list.find((one) => one.id === id);
        const one = { ...draft, id: before?.id ?? crypto.randomUUID(), isDefault: false };
        return keep({
          list: before
            ? here.list.map((other) => (other === before ? one : other))
            : [...here.list, one],
          chosen: one.id,
        });
      }
      const { data: saved } = await (id === undefined
        ? api<CustomerAddress>("POST", "me/addresses", toApi(draft))
        : api<CustomerAddress>("PATCH", `me/addresses/${id}`, toApi(draft)));
      setLast(fromApi(saved));
      if (id === undefined) setAdded({ user: user.id, address: fromApi(saved) });
      reload();
    },
    remove: async (one: Address) => {
      if (!user)
        return keep({ ...here, list: here.list.filter((other) => other.id !== one.id) });
      await api("DELETE", `me/addresses/${one.id}`).catch((error) => {
        // Already removed on another device.
        if (!(error instanceof ApiError) || error.status !== 404) throw error;
      });
      if (last?.id === one.id) setLast(null);
      setAdded(null);
      reload();
    },
    makeDefault: async (one: Address) => {
      await api("PUT", `me/addresses/${one.id}/default`);
      reload();
    },
  };
}
