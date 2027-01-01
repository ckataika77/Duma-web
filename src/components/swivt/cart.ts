"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError, Attempt, type Method } from "@/lib/api";
import type {
  BranchMenu,
  Channel,
  MenuDish,
  ModifierChoice,
  Order,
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
  /** When it is for, or null for as soon as possible. A cart from the same branch keeps its own time. */
  when: string | null;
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

/** Why a chosen time can't be kept. */
const timeText = (reason: string | null, name: string) =>
  reason === "not_offered"
    ? `${name} doesn’t take orders for later any more. Choose as soon as possible.`
    : "The time you chose isn’t available any more. Choose another.";

/** Says what went wrong with a cart in the customer's words. */
function cartProblem(error: unknown, name: string, channel: Channel) {
  if (!(error instanceof ApiError)) return new ApiError("Something went wrong. Try again.", 0);
  const say = (message: string) => new ApiError(message, error.status, error.code);
  if (error.code === "stale_resource")
    return say("Your cart was changed on another device. Check it and try again.");
  if (error.code === "branch_not_accepting") return say(refusalText(error.reason, name, channel));
  if (error.code === "channel_not_offered") return say(refusalText("not_offered", name, channel));
  if (error.code === "schedule_not_available") return say(timeText(error.reason, name));
  if (error.code === "price_changed")
    return say("The price has changed. Check the new total and order again.");
  if (error.status === 404) return say("That’s no longer on the menu.");
  return error;
}

type Guest = { from: Source; channel: Channel; when: string | null; lines: CartLine[] };

/** The account's cart, which the API prices, or one on this page while nobody is signed in. */
export function useCart(userId: number | undefined, addressId: number | null, near: string) {
  const toast = useToast();
  const [guest, setGuest] = useState<Guest | null>(null);
  const [server, setServer] = useState<{ user: number; cart: ServerCart | null } | null>(null);
  const [failed, setFailed] = useState<{ user: number; error: ApiError } | null>(null);
  const [busy, setBusy] = useState(false);
  const [turn, setTurn] = useState(0);
  /** Counts changes, so a read that started before one isn't shown after it. */
  const changes = useRef(0);
  const joining = useRef(false);
  const attempt = useRef(new Attempt());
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
    async (
      now: ServerCart | null,
      branch_id: number,
      channel: Channel,
      scheduled_for: string | null,
    ) =>
      now?.branch.id === branch_id
        ? now
        : send("PUT", "cart", now?.version ?? null, { branch_id, channel, scheduled_for }),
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
      } catch (error) {
        // A cart already shown stays as it was; the next change reads it again.
        if (current)
          setFailed({
            user: userId,
            error: error instanceof ApiError ? error : new ApiError("Something went wrong.", 0),
          });
        return;
      }
      if (!current || before !== changes.current) return;
      setFailed(null);
      if (!guest) return setServer({ user: userId, cart: now });

      // What was chosen before signing in goes into the account's cart.
      const { from, channel, when, lines } = guest;
      joining.current = true;
      changes.current++;
      try {
        const before = now;
        now = await cartAt(before, from.branchId, channel, when).catch((error) => {
          if (!when || !(error instanceof ApiError) || error.status !== 422) throw error;
          toast(cartProblem(error, from.name, channel).message);
          return cartAt(before, from.branchId, channel, null);
        });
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
  const when = (cart ? cart.schedule?.scheduled_for : guest?.when) ?? null;
  const badTime = cart?.quote?.schedule?.valid === false ? cart.quote.schedule : null;

  // Says which sizes matter, and has the photos.
  const menu = useApi<BranchMenu>(
    from
      ? `catalog/restaurants/${from.slug}/branches/${from.branchId}/menu${when && !badTime ? `?scheduled_for=${when}` : ""}`
      : null,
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
  const coupon = cart?.quote?.coupon ?? null;
  const discount = coupon?.discount_minor ?? 0;

  const findProblem = () => {
    if (!from || !lines.length) return "";
    if (badTime) return timeText(badTime.reason, from.name);
    if (branch && !branch.accepting) return refusalText(branch.reason, from.name, channel);
    if (lines.some((line) => line.refusal)) return "Change or remove what isn’t available.";
    if (!pickup && asked.error) return asked.error.message;
    if (!pickup && quote && !quote.eligible) return `${from.name} doesn’t deliver to this address.`;
    if (subtotal !== null && subtotal < minimum)
      // The total on screen includes the fee, which doesn’t count here.
      return `Add ${kwacha(minimum - subtotal)} more food to check out. ${from.name}’s minimum for ${channel} is ${kwacha(minimum)}${pickup ? "" : ", not counting the delivery fee"}.`;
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
    /** Whether the menu, with the photos, is still on its way. */
    menuLoading: menu.loading,
    /** Whether the account's cart hasn't been read yet, so nothing is known about it. */
    loading: userId !== undefined && !read,
    /** Why it couldn't be read. */
    error: !read && failed?.user === userId ? failed?.error : undefined,
    channel,
    /** When it is for, or null for as soon as possible. */
    when,
    busy,
    /** Amounts in tambala; null where they can't be known yet. */
    subtotal,
    fee,
    /** The account's coupon, and what it takes off the food. */
    coupon,
    discount,
    total: subtotal === null ? null : subtotal + (fee ?? 0) - discount,
    /** What stands in the way of ordering this, or empty. */
    problem: findProblem(),
    /** Adds a dish, in place of a cart from another branch. */
    add: async ({ item, from: source, channel: by, when: at }: Dish, choices: Choices, shown: Shown) => {
      if (userId !== undefined)
        return change(
          async (now) => put(await cartAt(now, source.branchId, by, at), item.id, choices),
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
          return { from: source, channel: by, when: at, lines: [added] };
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
    setWhen: async (next: string | null) => {
      if (next === when) return;
      if (userId === undefined) return setGuest((now) => now && { ...now, when: next });
      return change(
        async (now) =>
          now &&
          send("PUT", "cart", now.version, {
            branch_id: now.branch.id,
            channel,
            scheduled_for: next,
          }),
      );
    },
    /** Uses a coupon, in place of any other, or takes it off. Only for an account's cart. */
    setCoupon: (code: string | null) =>
      change(async (now) =>
        now
          ? code === null
            ? send("DELETE", "cart/coupon", now.version)
            : send("PUT", "cart/coupon", now.version, { code })
          : now,
      ),
    /** Reads the account's cart again. */
    reload: () => {
      setFailed(null);
      setTurn((value) => value + 1);
    },
    /** Whether the API has priced all of it, so it can be ordered. */
    ready: typeof cart?.quote?.total_minor === "number" && !guest,
    /** Fills the cart with an order's dishes, in place of what is in it. Gives how many are gone from the menu. */
    refill: async (order: Order) => {
      const at = order.schedule?.scheduled_for ?? null;
      let missing = 0;
      await change(
        async (now) => {
          // Nothing is taken out of the cart until there is something to put in.
          const { slug } = order.restaurant;
          const menu = await api<BranchMenu>(
            "GET",
            `catalog/restaurants/${slug}/branches/${order.branch.id}/menu`,
          ).catch((error) => {
            if (error instanceof ApiError && error.status === 404) return null;
            throw error;
          });
          const dishes = menu?.data.categories.flatMap((category) => category.items) ?? [];
          const left = order.lines.some(({ item, variant }) =>
            dishes.some(
              (dish) =>
                dish.id === item.id &&
                dish.available &&
                dish.variants.some((one) => one.id === variant.id && one.available),
            ),
          );
          if (!left) throw new ApiError("None of these dishes are on the menu now.", 0);
          // Another branch's cart is replaced in one step; this branch's would keep its dishes.
          const same = now?.branch.id === order.branch.id;
          if (now && same) await api("DELETE", "cart", { version: now.version });
          const before = same ? null : now;
          let next = await cartAt(
            before,
            order.branch.id,
            order.channel,
            at && Date.parse(at) > Date.now() ? at : null,
          ).catch((error) => {
            if (!at || !(error instanceof ApiError) || error.status !== 422) throw error;
            return cartAt(before, order.branch.id, order.channel, null);
          });
          for (const { item, variant, modifiers, quantity, instructions } of order.lines)
            try {
              next = await put(next, item.id, {
                variant_id: variant.id,
                modifiers: modifiers.map(({ group, options }) => ({
                  group_id: group.id,
                  option_ids: options.map((option) => option.id),
                })),
                quantity,
                instructions,
              });
            } catch (error) {
              if (!(error instanceof ApiError) || ![404, 422].includes(error.status)) throw error;
              missing++;
            }
          return next;
        },
        order.restaurant.name,
        order.channel,
      );
      return missing;
    },
    /** Orders what is in the cart, at the total that is on screen, and empties it. */
    checkout: async (details: {
      contact_phone: string | null;
      note: string | null;
      payment_method: Order["payment_method"];
    }) => {
      const total = cart?.quote?.total_minor;
      if (!cart || userId === undefined || typeof total !== "number")
        throw new ApiError("Your cart is still loading. Try again in a moment.", 0);
      setBusy(true);
      changes.current++;
      try {
        const { data: order } = await attempt.current.send<Order>("checkout", {
          ...details,
          cart_id: cart.id,
          version: cart.version,
          channel: cart.channel,
          ...(cart.channel === "delivery" && { address_id: cart.quote?.delivery?.address_id }),
          scheduled_for: when,
          expected_total_minor: total,
        });
        setServer({ user: userId, cart: null });
        return order;
      } catch (error) {
        // Shows what changed. Without an answer the cart stays, so the same
        // order can be sent again.
        if (error instanceof ApiError && error.status >= 400 && error.status < 500)
          setTurn((value) => value + 1);
        throw cartProblem(error, from?.name ?? "The restaurant", channel);
      } finally {
        setBusy(false);
      }
    },
  };
}
