"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronRight, Phone, ReceiptText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { api, ApiError, Attempt } from "@/lib/api";
import type { Network, Order, OrderStatus, OrderSummary, Payment, Ride } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useCommerce } from "../Commerce";
import { Dialog } from "../Dialog";
import {
  ApiForm,
  Failed,
  Field,
  kwacha,
  Loaded,
  moment,
  useApi,
  useRepeat,
  useToast,
} from "./kit";
import { RiderMap } from "./Map";
import { ReviewPanel } from "./Reviews";
import { failed, headline, over, statusText } from "./orderText";
import { timeLabel } from "./Schedule";
import { useSession } from "./Session";

function OrderBadge({ order }: { order: Pick<Order, "status" | "channel"> }) {
  const bad = failed(order.status);
  return (
    <span className={cn("status-label", bad || order.status === "awaiting_payment" ? "waiting" : "good")}>
      {statusText(order.status, order.channel === "pickup")}
    </span>
  );
}

/** The latest orders, and those still going, unpaid ones too. Read again when [at], the page, changes. */
export function useOpenOrders(at: string) {
  const { user } = useSession();
  const { data, reload, poll } = useApi<OrderSummary[]>(user ? "me/orders?per_page=50" : null);
  const open = data?.filter((order) => !over(order)) ?? [];
  useRepeat(poll, open.length ? 20_000 : null);
  const before = useRef(at);
  useEffect(() => {
    if (before.current === at) return;
    before.current = at;
    reload();
  }, [at, reload]);
  return { latest: data, open, reload };
}

/** Cancels an order that isn't paid and puts its dishes back in the cart, which placing it had emptied. */
export function ChangeOrder({
  reference,
  close,
  changed,
}: {
  reference: string;
  close: () => void;
  changed: () => void;
}) {
  const { cart } = useCommerce();
  const toast = useToast();
  return (
    <Dialog title="Change this order?" close={close}>
      <ApiForm
        submit="Change my order"
        send={async () => {
          const path = `me/orders/${reference}`;
          // It may have been paid, or have run out of time, since it was last read.
          const { data: order } = await api<Order>("GET", path);
          if (order.status === "awaiting_payment") await api("POST", `${path}/cancel`, { reason: null });
          else if (order.status !== "cancelled")
            throw new ApiError("This order is paid, so it stays as it is.", 0);
          toastMissing(toast, await cart.refill(order));
          changed();
        }}
      >
        <p className="text-sm!">
          It isn’t paid yet. We’ll cancel it and put its dishes back in your cart
          {cart.lines.length > 0 && ", in place of what is there now"}.
        </p>
        <p className="text-sm!">
          If you got a payment request on your phone, don’t approve it any more. If you already did,
          the money comes back to you.
        </p>
      </ApiForm>
    </Dialog>
  );
}

/** Fills the cart with a past order's dishes, asking first when something else is in it. */
function Reorder({
  order,
  openCart,
  small = false,
}: {
  /** One from the list is read in full first. */
  order: Order | OrderSummary;
  openCart: () => void;
  small?: boolean;
}) {
  const { cart } = useCommerce();
  const toast = useToast();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const fill = async () => {
    const full =
      "lines" in order
        ? order
        : (await api<Order>("GET", `me/orders/${encodeURIComponent(order.reference)}`)).data;
    const missing = await cart.refill(full);
    toastMissing(toast, missing);
    openCart();
  };
  return (
    <>
      <Button
        size={small ? "action" : "pill"}
        variant={small ? "outline" : undefined}
        aria-label={small ? `Reorder from ${order.restaurant.name}` : undefined}
        disabled={busy || cart.busy || cart.loading}
        onClick={async () => {
          if (cart.lines.length) return setAsking(true);
          setBusy(true);
          try {
            await fill();
          } catch (error) {
            toast(error instanceof Error ? error.message : "Try again.");
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "One moment" : "Reorder"}
      </Button>
      {asking && (
        <Dialog title="Replace your cart?" close={() => setAsking(false)}>
          <ApiForm submit="Replace cart" send={fill}>
            <p className="text-sm!">
              Your cart has dishes from {cart.from?.name ?? "a restaurant"}. Reordering clears them.
            </p>
          </ApiForm>
        </Dialog>
      )}
    </>
  );
}

function toastMissing(toast: (message: string) => void, missing: number) {
  if (missing)
    toast(
      missing === 1
        ? "One dish isn’t on the menu now and was left out"
        : `${missing} dishes aren’t on the menu now and were left out`,
    );
}

/** Everything the account has ordered, the latest first, in the phone app's two groups. */
export function Orders({
  open,
  explore,
  openCart,
}: {
  open: (reference: string) => void;
  explore: () => void;
  openCart: () => void;
}) {
  const [page, setPage] = useState(1);
  const orders = useApi<OrderSummary[]>(`me/orders?per_page=20&page=${page}`);
  useRepeat(orders.poll, orders.data?.some((order) => !over(order)) ? 20_000 : null);
  const last = orders.meta?.last_page ?? 1;
  return (
    <Loaded from={orders}>
      {(list) =>
        list.length ? (
          <>
            {[
              { title: "Active", orders: list.filter((order) => !over(order)) },
              { title: "Past", orders: list.filter(over) },
            ].map(
              ({ title, orders }) =>
                orders.length > 0 && (
                  <section key={title} className="mb-8">
                    <h2 className="mb-3 text-lg font-semibold">{title}</h2>
                    <div className="ops-panel">
                      {orders.map((order) => (
                        <div key={order.reference} className="live-row">
                          <button
                            className={cn("min-w-0 flex-1 text-left", over(order) && "max-md:basis-full")}
                            onClick={() => open(order.reference)}
                          >
                            <h3>{order.restaurant.name}</h3>
                            <p>
                              {[
                                `${order.item_count} ${order.item_count === 1 ? "item" : "items"}`,
                                kwacha(order.total_minor),
                                order.schedule
                                  ? `for ${timeLabel(order.schedule.scheduled_for)}`
                                  : moment(order.placed_at),
                              ].join(" · ")}
                            </p>
                          </button>
                          <span className="live-actions">
                            <OrderBadge order={order} />
                            {over(order) && <Reorder order={order} openCart={openCart} small />}
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-hidden
                              tabIndex={-1}
                              onClick={() => open(order.reference)}
                            >
                              <ChevronRight size={17} />
                            </Button>
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>
                ),
            )}
            {last > 1 && (
              <div className="live-actions mt-4">
                <Button variant="outline" size="action" disabled={page === 1} onClick={() => setPage(page - 1)}>
                  Newer
                </Button>
                <Button variant="outline" size="action" disabled={page >= last} onClick={() => setPage(page + 1)}>
                  Older
                </Button>
              </div>
            )}
          </>
        ) : (
          <div className="empty-state">
            <ReceiptText />
            <h2>No orders yet</h2>
            <p>What you order will show here, so you can follow it.</p>
            <Button size="pill" onClick={explore}>
              Explore restaurants
            </Button>
          </div>
        )
      }
    </Loaded>
  );
}

/** One order: where it is, what is in it, and what can still be done. */
export function OrderPage({
  reference,
  openRestaurant,
  openCart,
}: {
  reference: string;
  openRestaurant: (slug: string) => void;
  openCart: () => void;
}) {
  const read = useApi<Order>(`me/orders/${encodeURIComponent(reference)}`);
  const order = read.data;
  // The API can't tell us about changes, so an open order is read again.
  const owed = order?.payment?.refunds.some((refund) => refund.status === "owed");
  useRepeat(
    read.poll,
    !order ? null : order.status === "awaiting_payment" ? 4_000 : over(order) ? (owed ? 30_000 : null) : 10_000,
  );
  if (read.error?.status === 404)
    return (
      <div className="empty-state">
        <ReceiptText />
        <h2>We can’t find this order</h2>
        <p>It may belong to another account.</p>
      </div>
    );
  return (
    <Loaded from={read}>
      {(data) => (
        <>
          {read.error && <Failed error={read.error} retry={read.reload} />}
          <OrderView
            order={data}
            reload={read.reload}
            openRestaurant={openRestaurant}
            openCart={openCart}
          />
        </>
      )}
    </Loaded>
  );
}

function OrderView({
  order,
  reload,
  openRestaurant,
  openCart,
}: {
  order: Order;
  reload: () => void;
  openRestaurant: (slug: string) => void;
  openCart: () => void;
}) {
  const toast = useToast();
  const [asking, setAsking] = useState<"" | "cancel" | "change" | "dispute">("");
  const pickup = order.channel === "pickup";
  const { payment, delivery } = order;
  const reason = order.events.findLast((event) => event.reason)?.reason;
  // The owner decides these, and may give nothing back.
  const disputable =
    payment &&
    order.status === "delivery_failed" &&
    ["customer_unreachable", "customer_refused"].includes(order.delivery_failure_code ?? "") &&
    !payment.refunds.length;
  return (
    <>
      <div className="page-intro">
        <h1>{headline(order, order.status)}</h1>
        <p>
          {order.restaurant.name}, order {order.display_code}
          {order.schedule && ` · for ${timeLabel(order.schedule.scheduled_for)}`}
        </p>
      </div>
      <div className="checkout-layout">
        <div className="ops-stack min-w-0">
          {payment && <PaymentPanel order={order} payment={payment} reload={reload} />}
          {!pickup && ridden.includes(order.status) && <RiderPanel key={order.status} order={order} />}
          <ReviewPanel order={order} reload={reload} />
          <Progress order={order} />
          {["rejected", "cancelled"].includes(order.status) && reason && (
            <p className="allergen-note">
              {order.cancelled_by === "customer" ? "You wrote" : "The restaurant wrote"}: {reason}
            </p>
          )}
          {order.status === "delivery_failed" && (
            <p className="allergen-note">
              {{
                customer_unreachable: "Nobody could reach you at the address or by phone.",
                address_not_found: "The address couldn’t be found.",
                customer_refused: "The order was turned down at the door.",
                payment_not_collected: "The order wasn’t paid for at the door.",
              }[order.delivery_failure_code ?? ""] ?? "Something went wrong on the way."}
              {disputable && " The restaurant decides within 48 hours what you get back."}
            </p>
          )}
          <section className="ops-panel">
            {order.lines.map((line) => (
              <div className="live-row" key={line.line_number}>
                <div className="min-w-0">
                  <h3>
                    {line.quantity} × {line.item.name}
                  </h3>
                  <p>
                    {[
                      line.variant.name,
                      ...line.modifiers.flatMap((group) => group.options.map((option) => option.name)),
                      line.instructions,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <b className="text-sm font-medium tabular-nums">{kwacha(line.line_total_minor)}</b>
              </div>
            ))}
          </section>
        </div>
        <aside className="order-summary">
          <h2>{pickup ? "Pickup" : "Delivery"}</h2>
          <div>
            <span>
              {pickup
                ? `${order.restaurant.name}, ${order.branch.name}`
                : [delivery?.address_line, delivery?.area, delivery?.city]
                    .filter((part, i, all) => part && all.indexOf(part) === i)
                    .join(", ") || "Address removed"}
              {order.note && (
                <>
                  <br />
                  Your note: {order.note}
                </>
              )}
            </span>
          </div>
          <div>
            <span>Subtotal</span>
            <b>{kwacha(order.subtotal_minor)}</b>
          </div>
          {!pickup && (
            <div>
              <span>Delivery fee</span>
              <b>{order.delivery_fee_minor ? kwacha(order.delivery_fee_minor) : "Free"}</b>
            </div>
          )}
          {order.discount && (
            <div>
              <span>Coupon {order.discount.code}</span>
              <b>−{kwacha(order.discount.amount_minor)}</b>
            </div>
          )}
          <div className="summary-total">
            <span>{payment ? "Total" : over(order) ? "Total, in cash" : "To pay in cash"}</span>
            <strong>{kwacha(order.total_minor)}</strong>
          </div>
          {order.status === "awaiting_payment" && (
            <Button variant="outline" size="pill" onClick={() => setAsking("change")}>
              Change my order
            </Button>
          )}
          {(order.status === "pending" || order.status === "awaiting_payment") && (
            <Button variant="outline" size="pill" onClick={() => setAsking("cancel")}>
              Cancel order
            </Button>
          )}
          {disputable && (
            <Button variant="outline" size="pill" onClick={() => setAsking("dispute")}>
              Disagree with the refund
            </Button>
          )}
          {over(order) && (
            <>
              <Reorder order={order} openCart={openCart} />
              <Button variant="outline" size="pill" onClick={() => openRestaurant(order.restaurant.slug)}>
                See the menu
              </Button>
            </>
          )}
        </aside>
      </div>
      {asking === "change" && (
        <ChangeOrder reference={order.reference} close={() => setAsking("")} changed={openCart} />
      )}
      {(asking === "cancel" || asking === "dispute") && (
        <Dialog
          title={asking === "cancel" ? "Cancel this order?" : "Ask DumaBuy to look at it"}
          close={() => setAsking("")}
        >
          <ApiForm
            submit={asking === "cancel" ? "Cancel order" : "Send"}
            send={async (values) => {
              const text = values.text("reason");
              try {
                await api(
                  "POST",
                  `me/orders/${order.reference}/${asking === "cancel" ? "cancel" : "refund-dispute"}`,
                  { reason: text || null },
                );
              } finally {
                // The restaurant may have accepted it first.
                reload();
              }
              toast(asking === "cancel" ? "Order cancelled" : "Sent to DumaBuy");
              setAsking("");
            }}
          >
            <p className="text-sm!">
              {asking === "cancel"
                ? payment?.status === "paid"
                  ? "The restaurant hasn’t accepted it yet. What you paid goes back to the number you paid with."
                  : "You can cancel until the restaurant accepts it."
                : "If the restaurant decided to give nothing back and you think that’s wrong, say why. You can do this once."}
            </p>
            <Label>
              {asking === "cancel" ? "Reason (optional)" : "What happened?"}
              <Textarea name="reason" maxLength={200} required={asking === "dispute"} />
            </Label>
          </ApiForm>
        </Dialog>
      )}
    </>
  );
}

/** Nobody is sent before the restaurant has said yes. */
const ridden: OrderStatus[] = ["accepted", "preparing", "ready", "picked_up", "delivered", "delivery_failed"];

const vehicles: Record<string, string> = {
  on_foot: "On foot",
  bicycle: "Bicycle",
  motorcycle: "Motorbike",
  car: "Car",
};

/** Kilometres between two points, close enough for a town. */
const apart = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) =>
  111.32 * Math.hypot(a.lat - b.lat, (a.lng - b.lng) * Math.cos((a.lat * Math.PI) / 180));

/** Who brings the order, how far they are, and the code they ask for. Nothing when the restaurant delivers it. */
function RiderPanel({ order }: { order: Order }) {
  const { data, poll } = useApi<Ride>(`me/orders/${order.reference}/delivery`);
  useRepeat(poll, over(order) ? null : 10_000);
  if (!data) return null;
  if (data.status === "rider_changed" && !over(order))
    return (
      <p className="allergen-note">
        Your rider had to stop. {order.restaurant.name} is finishing this delivery.
      </p>
    );
  const { rider, position, delivery_code: code } = data;
  if (!rider) return null;
  const { latitude, longitude } = order.delivery ?? {};
  const home = latitude && longitude ? { lat: Number(latitude), lng: Number(longitude) } : null;
  const at = position && { lat: position.latitude, lng: position.longitude };
  const km = at && home ? apart(at, home) : null;
  const minutes = Math.floor((position?.age_seconds ?? 0) / 60);
  const said =
    data.status === "rider_assigned"
      ? `Collects your order from ${order.restaurant.name}`
      : data.status === "on_the_way"
        ? data.arrived_at
          ? "Is at your door"
          : km === null
            ? "Is on the way to you"
            : (km < 1 ? `${Math.round(km * 100) * 10} m away` : `${km.toFixed(1)} km away`) +
              (minutes ? `, ${minutes} min ago` : "")
        : data.status === "problem"
          ? "Couldn’t hand it over and is taking it back"
          : data.status === "delivered"
            ? "Brought your order"
            : "Tried to bring your order";
  return (
    <section className="ops-panel" aria-label="Your rider">
      {at && home && <RiderMap rider={at} home={home} />}
      <div className="live-row">
        <div className="min-w-0" aria-live="polite">
          <h3>{rider.display_name}</h3>
          <p>{said}</p>
          <p>
            {[vehicles[rider.vehicle.type], rider.vehicle.registration].filter(Boolean).join(" · ")}
          </p>
        </div>
        {rider.phone && (
          <Button
            variant="outline"
            size="action"
            nativeButton={false}
            render={<a href={`tel:${rider.phone}`} aria-label={`Call ${rider.display_name}`} />}
          >
            <Phone size={16} /> Call
          </Button>
        )}
      </div>
      {code && (
        <div className="live-row">
          <p>Give {rider.display_name} this code once you have your food, not before.</p>
          <strong
            className="text-2xl font-semibold tracking-[0.15em] tabular-nums"
            aria-label={`Delivery code ${code.split("").join(" ")}`}
          >
            {code}
          </strong>
        </div>
      )}
    </section>
  );
}

/** The steps to the food, with when each happened. */
function Progress({ order }: { order: Order }) {
  const pickup = order.channel === "pickup";
  const reached = new Map(order.events.map((event) => [event.status, event.occurred_at]));
  const steps: OrderStatus[] = [
    ...(order.payment ? (["awaiting_payment"] as const) : []),
    "pending",
    "accepted",
    "preparing",
    "ready",
    "picked_up",
    ...(pickup ? [] : (["delivered"] as const)),
  ];
  const stopped = failed(order.status);
  // An order that ended early shows how far it came, and where it stopped.
  const shown = stopped ? [...steps.filter((step) => reached.has(step)), order.status] : steps;
  const at = shown.indexOf(order.status);
  return (
    <ol className="ops-panel p-6" aria-label="Progress">
      {shown.map((step, i) => {
        const done = i < at || (i === at && over(order) && !stopped);
        const now = i === at && !done;
        const time = reached.get(step);
        return (
          <li
            key={step}
            aria-current={now ? "step" : undefined}
            className="relative flex gap-4 pb-6 last:pb-0"
          >
            {i < shown.length - 1 && (
              <span className={cn("absolute top-6 bottom-0 left-[11px] w-0.5", i < at ? "bg-foreground" : "bg-border")} />
            )}
            <span
              className={cn(
                "relative grid size-6 shrink-0 place-items-center rounded-full border-2",
                done && "border-foreground bg-foreground text-background",
                now && "border-foreground bg-brand",
                !done && !now && "border-border bg-card",
              )}
            >
              {done && <Check className="size-3.5" strokeWidth={3} />}
            </span>
            <span className={cn("text-[15px] leading-6", i > at && "text-muted-foreground", now && "font-semibold")}>
              {i < at && step === "awaiting_payment"
                ? "Placed"
                : i < at && step === "pending"
                  ? "Sent to the restaurant"
                  : statusText(step, pickup)}
              {time && i <= at && (
                <small className="block text-[13px] leading-5 font-normal text-muted-foreground tabular-nums">
                  {moment(time)}
                </small>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

const networks: Record<Network, string> = {
  airtel_money: "Airtel Money",
  tnm_mpamba: "TNM Mpamba",
};
/** Which network a Malawian number is on: 099 and 098 are Airtel's, 088 and 089 TNM's. */
const networkOf = (phone: string): Network =>
  /^(\+?265|0)?8/.test(phone.replace(/[\s-]/g, "")) ? "tnm_mpamba" : "airtel_money";

/** Pays for the order, or says how paying went and what is coming back. */
function PaymentPanel({
  order,
  payment,
  reload,
}: {
  order: Order;
  payment: Payment;
  reload: () => void;
}) {
  const own = useSession().user?.phone ?? "";
  const attempt = useRef(new Attempt());
  const charge = payment.charges.at(-1);
  // The form goes away while a payment is under way, so what was typed is kept
  // here. A last try from another number is never swapped for the account's own.
  const [phone, setPhone] = useState(charge && !own.endsWith(charge.phone_last4) ? "" : own);
  const [network, setNetwork] = useState<Network>(charge?.network ?? networkOf(own));
  const left = useSecondsTo(payment.expires_at);
  const waiting = charge?.status === "processing";
  const inTime = left > 0;

  return (
    <section className="ops-panel" aria-live="polite">
      {payment.status === "pending" && order.status === "awaiting_payment" && (
        <>
          <div className="ops-panel-heading pb-0!">
            <div>
              <h3>{waiting ? "Check your phone" : `Pay ${kwacha(payment.amount_minor)}`}</h3>
              <p className="text-sm!">
                {waiting
                  ? `Enter your PIN in the ${networks[charge.network]} message on the number ending ${charge.phone_last4}. This page changes by itself when it’s paid.`
                  : payment.can_pay || inTime
                    ? "The restaurant gets your order once it’s paid."
                    : "The time to pay has run out. We’re closing this order."}
              </p>
            </div>
            {inTime && (
              <strong className="text-xl font-semibold tabular-nums" aria-label="Time left to pay">
                {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
              </strong>
            )}
          </div>
          {/* The API says whether it can still be paid: this device's clock may be wrong. */}
          {payment.can_pay ? (
            <ApiForm
              submit="Pay now"
              send={async (values) => {
                await attempt.current.send(`me/orders/${order.reference}/payments`, {
                  network,
                  phone: values.text("phone"),
                });
                reload();
              }}
            >
              {charge?.status === "failed" && (
                <p className="form-error">
                  The payment from the number ending {charge.phone_last4} didn’t go through. You can
                  try again.
                </p>
              )}
              <RadioGroup
                aria-label="Pay with"
                className="gap-0"
                value={network}
                onValueChange={(next) => setNetwork(next as Network)}
              >
                {(Object.keys(networks) as Network[]).map((one) => (
                  <Label key={one} className="flex! min-h-12 items-center gap-3 text-[15px]! text-foreground!">
                    <RadioGroupItem value={one} className="size-5 [&_[data-slot=radio-group-indicator]]:size-full" />
                    {networks[one]}
                  </Label>
                ))}
              </RadioGroup>
              <Field
                label="Number to pay from"
                name="phone"
                type="tel"
                autoComplete="tel"
                maxLength={32}
                defaultValue={phone}
                placeholder="+265"
                onChange={(event) => {
                  setPhone(event.target.value);
                  setNetwork(networkOf(event.target.value));
                }}
              />
            </ApiForm>
          ) : (
            <div className="h-6" />
          )}
        </>
      )}
      {payment.status !== "pending" && (
        <div className="ops-panel-heading">
          <div>
            <h3>
              {payment.status === "paid"
                ? `Paid ${kwacha(payment.amount_minor)}`
                : payment.status === "verifying"
                  ? "We’re checking your payment"
                  : "Not paid"}
            </h3>
            <p className="text-sm!">
              {payment.status === "paid"
                ? charge && `With ${networks[charge.network]}, number ending ${charge.phone_last4}`
                : payment.status === "verifying"
                  ? "Your mobile money network hasn’t confirmed it yet. Don’t pay again: the order goes on by itself, or your money comes back."
                  : charge?.status === "to_be_refunded" || charge?.status === "under_review"
                    ? "Money arrived for this order after it closed. It goes back to you."
                    : "This order was closed before it was paid."}
            </p>
          </div>
        </div>
      )}
      {payment.refunds.map((refund) => (
        <div className="live-row" key={refund.reference}>
          <div>
            <h3>Refund of {kwacha(refund.amount_minor)}</h3>
            <p>
              {refund.status === "paid"
                ? "Sent to the number you paid with."
                : "On its way to the number you paid with."}
            </p>
          </div>
        </div>
      ))}
    </section>
  );
}

function useSecondsTo(iso: string) {
  const until = Date.parse(iso);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return Math.max(0, Math.ceil((until - now) / 1000));
}
