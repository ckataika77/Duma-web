"use client";

import { useState } from "react";
import { ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/api";
import type { Order } from "@/lib/types";
import { NOTE } from "../cart";
import { useCommerce } from "../Commerce";
import { placeText } from "../places";
import { ApiForm, Field, kwacha } from "./kit";
import { timeLabel } from "./Schedule";
import { useSession } from "./Session";

/** The last step: who to call, how to pay, and the total being agreed to. */
export function Checkout({
  placed,
  openAccount,
  explore,
}: {
  placed: (reference: string) => void;
  openAccount: () => void;
  explore: () => void;
}) {
  const { address, cart } = useCommerce();
  const user = useSession().user!;
  const [method, setMethod] = useState<Order["payment_method"]>("cash");
  /** Learnt from the API's refusal: it has no way to ask beforehand. */
  const [cashOnly, setCashOnly] = useState("");
  const pickup = cart.channel === "pickup";

  if (!cart.lines.length || !cart.from)
    return (
      <div className="empty-state">
        <ShoppingBag />
        <h2>Your cart is empty</h2>
        <p>Add something first, then come back here.</p>
        <Button size="pill" onClick={explore}>
          Explore restaurants
        </Button>
      </div>
    );
  if (!user.has_verified_contact)
    return (
      <div className="empty-state">
        <h2>Confirm your phone or email first</h2>
        <p>Restaurants need to know they can reach you. We’ll send you a 6-digit code.</p>
        <Button size="pill" onClick={openAccount}>
          Go to account settings
        </Button>
      </div>
    );

  const stuck = cart.problem || (!pickup && !address ? "Choose where to deliver first." : "");
  return (
    <div className="checkout-layout">
      <ApiForm
        className="form-panel max-w-none!"
        submit={
          // Mobile money is paid on the next page.
          (method === "online" ? "Continue to payment" : "Place order") +
          (cart.total === null || stuck || !cart.ready ? "" : ` · ${kwacha(cart.total)}`)
        }
        send={async (values) => {
          if (stuck) throw new ApiError(stuck, 0);
          try {
            const order = await cart.checkout({
              contact_phone: values.text("contact_phone") || null,
              note: values.text("note") || null,
              payment_method: method,
            });
            placed(order.reference);
          } catch (error) {
            if (error instanceof ApiError && error.code.startsWith("online_payment")) {
              setCashOnly(error.message);
              setMethod("cash");
            }
            throw error;
          }
        }}
      >
        <Field
          label="Phone number for this order"
          name="contact_phone"
          type="tel"
          autoComplete="tel"
          maxLength={32}
          defaultValue={user.phone ?? ""}
          placeholder="+265"
          hint={
            pickup
              ? "The restaurant calls this number if something is wrong."
              : "The restaurant or rider calls this number if they can’t find you."
          }
        />
        <Label>
          Note for the restaurant (optional)
          <Textarea name="note" maxLength={NOTE} placeholder="Anything they should know?" />
        </Label>
        <fieldset className="option-fieldset">
          <legend>How will you pay?</legend>
          <RadioGroup
            aria-label="How will you pay?"
            className="gap-0"
            value={method}
            onValueChange={(next) => setMethod(next as Order["payment_method"])}
          >
            <Label>
              <RadioGroupItem value="cash" className="size-5 [&_[data-slot=radio-group-indicator]]:size-full" />
              <span>{pickup ? "Cash when you collect" : "Cash when it arrives"}</span>
            </Label>
            <Label>
              <RadioGroupItem value="online" disabled={Boolean(cashOnly)} className="size-5 [&_[data-slot=radio-group-indicator]]:size-full" />
              <span>Airtel Money or TNM Mpamba</span>
            </Label>
          </RadioGroup>
          {method === "online" && (
            <p className="mt-2 text-sm text-muted-foreground">
              You pay on the next page, within 15 minutes. The restaurant gets the order once you
              have paid.
            </p>
          )}
          {cashOnly && <p className="form-error mt-2">{cashOnly}</p>}
        </fieldset>
      </ApiForm>
      <aside className="order-summary">
        <h2>{cart.from.name}</h2>
        <div>
          <span>
            {pickup ? "Pick up from the restaurant" : address ? `Deliver to ${placeText(address)}` : "No delivery address"}
            <br />
            {cart.when ? `For ${timeLabel(cart.when)}` : "As soon as possible"}
          </span>
        </div>
        {cart.lines.map((line) => (
          <div key={line.id} className="gap-4">
            <span>
              {line.quantity} × {line.name}
            </span>
            <b>{line.price === null ? "–" : kwacha(line.price * line.quantity)}</b>
          </div>
        ))}
        {!pickup && (
          <div>
            <span>Delivery fee</span>
            <b>{cart.fee === null ? "–" : cart.fee ? kwacha(cart.fee) : "Free"}</b>
          </div>
        )}
        {cart.discount > 0 && (
          <div>
            <span>Coupon {cart.coupon?.code}</span>
            <b>−{kwacha(cart.discount)}</b>
          </div>
        )}
        {cart.coupon?.refusal && (
          <p className="form-error">
            Coupon {cart.coupon.code} takes nothing off. {cart.coupon.refusal.message}
          </p>
        )}
        <div className="summary-total">
          <span>Total</span>
          <strong>{cart.total === null ? "–" : kwacha(cart.total)}</strong>
        </div>
        {stuck && <p className="form-error">{stuck}</p>}
      </aside>
    </div>
  );
}
