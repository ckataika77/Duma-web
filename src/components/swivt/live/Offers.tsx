"use client";

import { useState } from "react";
import { Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Offer } from "@/lib/types";
import { useCommerce } from "../Commerce";
import { ActionButton, ApiForm, Field, kwacha, Loaded, moment, useApi } from "./kit";
import { useSession } from "./Session";

/** What a coupon takes off, such as "20% off, up to MWK 5,000". */
const offerText = (offer: Offer) =>
  offer.type === "percent"
    ? `${offer.percent}% off${offer.max_discount_minor ? `, up to ${kwacha(offer.max_discount_minor)}` : ""}`
    : `${kwacha(offer.amount_minor ?? 0)} off`;
/** Such as "On Chambo, Chips and 2 more". */
const dishesText = (dishes: { name: string }[]) =>
  `On ${dishes
    .slice(0, 3)
    .map((dish) => dish.name)
    .join(", ")}${dishes.length > 3 ? ` and ${dishes.length - 3} more` : ""}`;
const conditions = (offer: Offer) =>
  [
    ...(offer.menu_items?.length
      ? [
          dishesText(offer.menu_items),
          ...(offer.minimum_order_minor ? [`with food from ${kwacha(offer.minimum_order_minor)} in all`] : []),
        ]
      : [offer.minimum_order_minor ? `On food from ${kwacha(offer.minimum_order_minor)}` : "On any food"]),
    ...(offer.ends_at ? [`until ${moment(offer.ends_at)}`] : []),
  ].join(", ");

/** The coupons restaurants show to everyone. */
export function Offers({ open, explore }: { open: (slug: string) => void; explore: () => void }) {
  const offers = useApi<Offer[]>("catalog/coupons?per_page=50", true);
  return (
    <Loaded from={offers}>
      {(list) =>
        list.length ? (
          <div className="ops-panel">
            {list.map((offer) => (
              <div key={`${offer.restaurant.slug}/${offer.code}`} className="live-row flex-wrap">
                <div className="min-w-0">
                  <h3>{offer.restaurant.name}</h3>
                  <p className="text-[15px]! text-foreground!">{offerText(offer)}</p>
                  <p>{conditions(offer)}</p>
                  <p>
                    Use code <b className="text-foreground">{offer.code}</b> in your cart
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="action"
                  aria-label={`See the menu of ${offer.restaurant.name}`}
                  onClick={() => open(offer.restaurant.slug)}
                >
                  See the menu
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <Tag size={28} strokeWidth={1.5} />
            <h2>No offers right now</h2>
            <p>Coupons from restaurants show here while they can be used.</p>
            <Button size="pill" onClick={explore}>
              Explore restaurants
            </Button>
          </div>
        )
      }
    </Loaded>
  );
}

/** A restaurant's coupons, on its page. Extras: nothing shows while they can't be read. */
export function KitchenOffers({ slug }: { slug: string }) {
  const { data } = useApi<Offer[]>(`catalog/coupons?restaurant=${encodeURIComponent(slug)}`);
  if (!data?.length) return null;
  return (
    <ul className="mt-5 flex flex-wrap justify-center gap-2" aria-label="Offers">
      {data.map((offer) => (
        <li
          key={offer.code}
          className="flex items-start gap-2.5 rounded-[14px] border border-border bg-card px-4 py-3 text-left text-sm"
        >
          <Tag aria-hidden className="mt-0.5 size-4 text-brand-ink" />
          <span>
            <b className="font-semibold">{offerText(offer)}</b> with code <b className="font-semibold">{offer.code}</b>
            <br />
            <span className="text-muted-foreground">{conditions(offer)}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** The cart's coupon, or the place to enter one. */
export function CouponBox() {
  const { cart } = useCommerce();
  const session = useSession();
  const [adding, setAdding] = useState(false);
  const { coupon } = cart;
  if (coupon)
    return (
      <>
        <div className="gap-4">
          <span className="flex flex-wrap items-center gap-x-3">
            Coupon {coupon.code}
            <ActionButton
              variant="link"
              className="live-link h-auto px-0 py-0"
              run={() => cart.setCoupon(null)}
              done="Coupon removed"
            >
              Remove
            </ActionButton>
          </span>
          {cart.discount > 0 && <b className="whitespace-nowrap">−{kwacha(cart.discount)}</b>}
        </div>
        {coupon.refusal && (
          <p className="form-error">
            {coupon.refusal.code === "minimum_order" && coupon.minimum_order_minor
              ? `Your coupon works on food from ${kwacha(coupon.minimum_order_minor)}.`
              : coupon.refusal.message}
          </p>
        )}
      </>
    );
  if (!adding)
    return (
      <div className="gap-4">
        <span>Have a coupon?</span>
        <Button
          variant="link"
          className="live-link h-auto px-0 py-0"
          disabled={cart.loading}
          // Who used a coupon before is only known with an account.
          onClick={() => (session.user ? setAdding(true) : session.openAuth("login"))}
        >
          {session.user ? "Enter code" : "Sign in to use it"}
        </Button>
      </div>
    );
  return (
    <ApiForm
      className="p-0! pb-3!"
      submit="Use coupon"
      send={async (values) => {
        await cart.setCoupon(values.text("code"));
        setAdding(false);
      }}
    >
      <Field label="Coupon code" name="code" maxLength={20} autoCapitalize="characters" autoComplete="off" spellCheck={false} autoFocus />
    </ApiForm>
  );
}
