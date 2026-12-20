"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError, type Method } from "@/lib/api";
import type {
  BranchMenu,
  Channel,
  MenuDish,
  ModifierChoice,
  Quote,
  ServerCart,
  ServerLine,
} from "@/lib/types";
import { kwacha, useApi, useToast } from "./live/kit";

/** The branch a dish comes from. A cart holds one branch's food. */
export type Source = { slug: string; name: string; branchId: number };
export type Dish = {
  item: MenuDish;
  groups: ModifierChoice[];
  from: Source;
  /** How it would reach the customer: pickup where the branch can't deliver to them. */
  channel: Channel;
  /** The cart line being changed. Not set when adding. */
  line?: CartLine;
};
/** What was chosen for a dish, as the API takes it. */
export type Choices = {
  variant_id: number;
  modifiers: { group_id: number; option_ids: number[] }[];
  quantity: number;
  instructions: string | null;
};
export type CartLine = Choices & {
  id: number | string;
  itemId: number;
  name: string;
  image: string | null;
  /** For one, in tambala. Null while the dish can't be ordered. */
  price: number | null;
  options: string;
  /** Why the restaurant can't make it now. */
  refusal: string | null;
};
/** How a line is shown until the API has priced it. */
type Shown = Pick<CartLine, "price" | "options">;

/** The most the API takes: of one dish in a line, and letters in a note. */
export const MOST = 50;
export const NOTE = 200;

/** Whether two are the same dish made the same way, whatever the quantity. */
const same = (a: Choices, b: Choices) => {
  const key = ({ variant_id, modifiers, instructions }: Choices) =>
    JSON.stringify([
      variant_id,
      instructions || null,
      modifiers.flatMap((group) => group.option_ids).sort((x, y) => x - y),
    ]);
  return key(a) === key(b);
};
const choicesOf = (line: ServerLine): Choices => ({
  variant_id: line.variant.id,
  modifiers: line.modifiers.map(({ group, options }) => ({
    group_id: group.id,
    option_ids: options.map((option) => option.id),
  })),
  quantity: line.quantity,
  instructions: line.instructions,
});

const refusalText = (reason: string | null, name: string, channel: Channel) =>
  reason === "closed"
    ? `${name} is closed now.`
    : reason === "not_offered"
      ? `${name} doesn’t offer ${channel}.`
      : `${name} isn’t taking orders right now.`;

/** Says what went wrong with a cart in the customer's words. */
function cartProblem(error: unknown, name: string, channel: Channel) {
  if (!(error instanceof ApiError)) return new ApiError("Something went wrong. Try again.", 0);
  const say = (message: string) => new ApiError(message, error.status, error.code);
  if (error.code === "stale_resource")
    return say("Your cart was changed on another device. Check it and try again.");
  if (error.code === "branch_not_accepting") return say(refusalText(error.reason, name, channel));
  if (error.code === "channel_not_offered") return say(refusalText("not_offered", name, channel));
  if (error.status === 404) return say("That’s no longer on the menu.");
  return error;
}

type Guest = { from: Source; channel: Channel; lines: CartLine[] };

/** The account's cart, which the API prices, or one on this page while nobody is signed in. */
export function useCart(userId: number | undefined, addressId: number | null, near: string) {
  const toast = useToast();
  const [guest, setGuest] = useState<Guest | null>(null);
  const [server, setServer] = useState<{ user: number; cart: ServerCart | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [turn, setTurn] = useState(0);
  /** Counts changes, so a read that started before one isn't shown after it. */
  const changes = useRef(0);
  const joining = useRef(false);
  const read = userId !== undefined && server?.user === userId;
  const cart = read ? server.cart : null;

  const send = useCallback(
    async (method: Method, path: string, version: number | null, body: object = {}) =>
      (
        await api<ServerCart>(method, path, {
          ...body,
          version,
          ...(addressId !== null && { address_id: addressId }),
        })
      ).data,
    [addressId],
  );
  /** The branch's cart, in place of any other. */
  const cartAt = useCallback(
    async (now: ServerCart | null, branchId: number, channel: Channel) =>
      now?.branch.id === branchId
        ? now
        : send("PUT", "cart", now?.version ?? null, { branch_id: branchId, channel }),
    [send],
  );
  /** Adds a dish, to the line that is already there for the same choices. */
  const put = useCallback(
    async (now: ServerCart, itemId: number, choices: Choices) => {
      const line = now.lines.find((one) => one.item.id === itemId && same(choicesOf(one), choices));
      return line
        ? send("PATCH", `cart/lines/${line.id}`, now.version, {
            quantity: Math.min(MOST, line.quantity + choices.quantity),
          })
        : send("POST", "cart/lines", now.version, { item_id: itemId, ...choices });
    },
    [send],
  );

  useEffect(() => {
    if (userId === undefined || joining.current) return;
    let current = true;
    const before = changes.current;
    void (async () => {
      let now: ServerCart | null;
      try {
        const path = `cart${addressId === null ? "" : `?address_id=${addressId}`}`;
        now = (await api<ServerCart | null>("GET", path)).data;
      } catch {
        // The cart stays as it was; the next change reads it again.
        return;
      }
      if (!current || before !== changes.current) return;
      if (!guest) return setServer({ user: userId, cart: now });

      // What was chosen before signing in goes into the account's cart.
      const { from, channel, lines } = guest;
      joining.current = true;
      changes.current++;
      try {
        now = await cartAt(now, from.branchId, channel);
        for (const { name, itemId, variant_id, modifiers, quantity, instructions } of lines)
          try {
            now = await put(now, itemId, { variant_id, modifiers, quantity, instructions });
          } catch (error) {
            toast(`${name} wasn’t added. ${cartProblem(error, from.name, channel).message}`);
          }
      } catch (error) {
        toast(cartProblem(error, from.name, channel).message);
      }
      joining.current = false;
      setServer({ user: userId, cart: now });
      // This also reads the cart again, for an address that arrived meanwhile.
      setGuest(null);
    })();
    return () => {
      current = false;
    };
  }, [userId, addressId, turn, guest, cartAt, put, toast]);

  const from: Source | null = cart?.lines.length
    ? { slug: cart.restaurant.slug, name: cart.restaurant.name, branchId: cart.branch.id }
    : (guest?.from ?? null);
  const channel: Channel = cart?.channel ?? guest?.channel ?? "delivery";

  // Says which sizes matter, and has the photos.
  const menu = useApi<BranchMenu>(
    from ? `catalog/restaurants/${from.slug}/branches/${from.branchId}/menu` : null,
  );
  const dishes = menu.data?.categories.flatMap((category) => category.items) ?? [];
  const lines: CartLine[] = cart
    ? cart.lines.map((line) => {
        const dish = dishes.find((one) => one.id === line.item.id);
        return {
          ...choicesOf(line),
          id: line.id,
          itemId: line.item.id,
          name: line.item.name,
          image: dish?.image?.url ?? null,
          price: line.unit_price_minor,
          options: [
            ...(dish && dish.variants.length > 1 ? [line.variant.name] : []),
            ...line.modifiers.flatMap((group) => group.options.map((option) => option.name)),
          ].join(" · "),
          refusal: line.refusal?.message ?? null,
        };
      })
    : (guest?.lines ?? []);

  // The account's cart has its own quote for a saved address.
  const asked = useApi<Quote>(
    from && near && channel === "delivery" && !cart?.quote?.delivery
      ? `catalog/restaurants/${from.slug}/branches/${from.branchId}/delivery-quote?${near}`
      : null,
  );
  const quote = cart?.quote?.delivery ?? asked.data ?? null;
  const pickup = channel === "pickup";
  const subtotal = cart
    ? (cart.quote?.subtotal_minor ?? null)
    : lines.reduce((sum, line) => sum + (line.price ?? 0) * line.quantity, 0);
  const fee = pickup ? 0 : quote?.eligible ? quote.fee_minor : null;
  const minimum = (pickup ? cart?.quote?.minimum_order_minor : quote?.minimum_order_minor) ?? 0;
  const branch = cart?.quote?.branch;

  const findProblem = () => {
    if (!from || !lines.length) return "";
    if (branch && !branch.accepting) return refusalText(branch.reason, from.name, channel);
    if (lines.some((line) => line.refusal)) return "Change or remove what isn’t available.";
    if (!pickup && asked.error) return asked.error.message;
    if (!pickup && quote && !quote.eligible) return `${from.name} doesn’t deliver to this address.`;
    if (subtotal !== null && subtotal < minimum)
      return `${from.name} takes ${channel} orders from ${kwacha(minimum)}.`;
    return "";
  };

  /** Makes a change to the account's cart, and shows what the API answers. */
  const change = async (
    steps: (now: ServerCart | null) => Promise<ServerCart | null>,
    name = from?.name ?? "The restaurant",
    by = channel,
  ) => {
    if (userId === undefined || !read || guest || busy) {
      if (!busy) setTurn((value) => value + 1);
      throw new ApiError("Your cart is still loading. Try again in a moment.", 0);
    }
    setBusy(true);
    changes.current++;
    try {
      setServer({ user: userId, cart: await steps(cart) });
    } catch (error) {
      // Shows what the account has now, whichever step failed.
      setTurn((value) => value + 1);
      throw cartProblem(error, name, by);
    } finally {
      setBusy(false);
    }
  };
  const editGuest = (edit: (lines: CartLine[]) => CartLine[]) =>
    setGuest((now) => {
      const next = now ? edit(now.lines) : [];
      return now && next.length ? { ...now, lines: next } : null;
    });

  return {
    lines,
    /** The branch the cart is from, if anything is in it. */
    from,
    /** Its menu, for changing a line's choices. */
    menu: menu.data,
    channel,
    busy,
    /** Amounts in tambala; null where they can't be known yet. */
    subtotal,
    fee,
    total: subtotal === null ? null : subtotal + (fee ?? 0),
    /** What stands in the way of ordering this, or empty. */
    problem: findProblem(),
    /** Adds a dish, in place of a cart from another branch. */
    add: async ({ item, from: source, channel: by }: Dish, choices: Choices, shown: Shown) => {
      if (userId !== undefined)
        return change(
          async (now) => put(await cartAt(now, source.branchId, by), item.id, choices),
          source.name,
          by,
        );
      const added: CartLine = {
        ...choices,
        ...shown,
        id: crypto.randomUUID(),
        itemId: item.id,
        name: item.name,
        image: item.image?.url ?? null,
        refusal: null,
      };
      setGuest((now) => {
        if (now?.from.branchId !== source.branchId)
          return { from: source, channel: by, lines: [added] };
        const match = now.lines.find((one) => one.itemId === item.id && same(one, choices));
        const more = (one: CartLine) => ({
          ...one,
          quantity: Math.min(MOST, one.quantity + choices.quantity),
        });
        return {
          ...now,
          lines: match
            ? now.lines.map((one) => (one === match ? more(one) : one))
            : [...now.lines, added],
        };
      });
    },
    /** Changes a line's choices. */
    edit: async (id: CartLine["id"], choices: Choices, shown: Shown) => {
      if (userId !== undefined)
        return change((now) => send("PATCH", `cart/lines/${id}`, now?.version ?? null, choices));
      editGuest((now) =>
        now.map((one) => (one.id === id ? { ...one, ...choices, ...shown } : one)),
      );
    },
    /** Sets how many, removing the line at none. */
    quantity: async (id: CartLine["id"], quantity: number) => {
      if (userId === undefined)
        return editGuest((now) =>
          now
            .map((one) => (one.id === id ? { ...one, quantity } : one))
            .filter((one) => one.quantity > 0),
        );
      return change(async (now) => {
        const version = now?.version ?? null;
        if (quantity > 0) return send("PATCH", `cart/lines/${id}`, version, { quantity });
        if (now && now.lines.length > 1) return send("DELETE", `cart/lines/${id}`, version);
        await api("DELETE", "cart", { version });
        return null;
      });
    },
    setChannel: async (next: Channel) => {
      if (next === channel) return;
      if (userId === undefined) return setGuest((now) => now && { ...now, channel: next });
      return change(
        async (now) =>
          now && send("PUT", "cart", now.version, { branch_id: now.branch.id, channel: next }),
        from?.name,
        next,
      );
    },
  };
}
