"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import { MOST, type CartLine } from "./cart";
import { CommerceProvider, useCommerce } from "./Commerce";
import { ProductDetails } from "./ProductDetails";
import { useOldLinks, useRoute } from "./navigation";
import { AccountSettings } from "./live/Account";
import { AddressBook } from "./live/Addresses";
import { AuthDialog } from "./live/AuthDialog";
import { CustomerHome } from "./live/Home";
import { Failed, kwacha, ToastProvider, useToast } from "./live/kit";
import { SessionProvider, useSession } from "./live/Session";
import { Checkout } from "./live/Checkout";
import { Help } from "./live/Help";
import { News, useNews } from "./live/News";
import { CouponBox, Offers } from "./live/Offers";
import { ChangeOrder, OrderPage, Orders, useOpenOrders } from "./live/Orders";
import { TimeDialog, timeLabel } from "./live/Schedule";
import { chip, dishOf, Explore, RestaurantPage, Saved } from "./live/Storefront";
import { placeText } from "./places";
import type { OrderSummary as OpenOrder } from "@/lib/types";
import { AccountPanel, BottomNav, Header, type CustomerPage } from "./shell";
import { Dialog } from "./Dialog";
import {
  ArrowLeft,
  ChevronRight,
  CircleHelp,
  MapPin,
  Minus,
  Plus,
  Settings,
  ShoppingBag,
  UserRound,
  type LucideIcon,
} from "lucide-react";

function PageIntro({ title, copy }: { title: string; copy?: string }) {
  return (
    <div className="page-intro">
      <h1>{title}</h1>
      {copy && <p>{copy}</p>}
    </div>
  );
}

const pageText = {
  explore: ["Explore restaurants", "Find your next favourite from kitchens near you."],
  orders: ["Your orders", "What’s on its way, and what you had before."],
  notifications: ["Notifications", "What happened to your latest orders."],
  offers: ["Offers", "Coupons from restaurants on DumaBuy."],
  saved: ["Saved restaurants", "Your shortcuts to the places you love."],
  profile: ["Your account", "Your details, addresses and devices."],
  help: ["Help", "Common questions about ordering, paying and refunds."],
};
const accountSections: [LucideIcon, string, string][] = [
  [MapPin, "Addresses", "Where your food goes"],
  [Settings, "Account settings", "Name, email, phone, password and devices"],
];

function CustomerSubPage({
  page,
  setPage,
  openRestaurant,
  unpaid,
  news,
  readOrders,
}: {
  page: Exclude<CustomerPage, "home">;
  /** The latest order still to be paid for. */
  unpaid?: OpenOrder;
  news: ReturnType<typeof useNews>;
  /** Reads the open orders again. */
  readOrders: () => void;
  setPage: (v: CustomerPage) => void;
  openRestaurant: (slug: string) => void;
}) {
  const route = useRoute();
  const session = useSession();
  const { cart } = useCommerce();
  if (page === "restaurant")
    return (
      <RestaurantPage key={route.section} slug={route.section} back={() => setPage("explore")} />
    );
  if (page === "cart")
    return (
      <Cart
        explore={() => setPage("explore")}
        checkOut={() => setPage("checkout")}
        unpaid={unpaid}
        changed={readOrders}
        pay={(reference) => route.navigate("orders", reference)}
      />
    );
  if (page === "checkout" || (page === "orders" && route.section && session.user))
    return (
      <main className="subpage narrow-page">
        <Button
          variant="outline"
          size="action"
          className="back-link"
          onClick={() => setPage(page === "orders" ? "orders" : "cart")}
        >
          <ArrowLeft size={16} /> {page === "orders" ? "All orders" : "Back to cart"}
        </Button>
        {page === "orders" ? (
          <OrderPage
            key={route.section}
            reference={route.section}
            openRestaurant={openRestaurant}
            openCart={() => setPage("cart")}
          />
        ) : !session.ready || (session.user && cart.loading) ? (
          <>
            <PageIntro title="Checkout" />
            {cart.error ? (
              <Failed error={cart.error} retry={cart.reload} />
            ) : (
              <CheckoutSkeleton />
            )}
          </>
        ) : session.user ? (
          <>
            <PageIntro title="Checkout" />
            <Checkout
              // Back then leads to the cart, not to a checkout with nothing in it.
              placed={(reference) => route.navigate("orders", reference, true)}
              openAccount={() => route.navigate("profile", "Account settings")}
              explore={() => setPage("explore")}
            />
          </>
        ) : (
          <SignInPrompt />
        )}
      </main>
    );
  if (page === "profile" && accountSections.some(([, title]) => title === route.section))
    return (
      <main className="subpage account-page">
        <Button variant="outline" size="action" className="back-link" onClick={() => setPage("profile")}>
          <ArrowLeft size={16} /> Back to profile
        </Button>
        <PageIntro title={route.section} />
        {!session.user ? (
          session.ready && <SignInPrompt />
        ) : route.section === "Addresses" ? (
          <div className="live-account">
            <AddressBook />
          </div>
        ) : (
          <AccountSettings key={session.user.id} />
        )}
      </main>
    );
  const [title, copy] = pageText[page];
  // Anyone can look around. What belongs to one person needs an account.
  if (!session.user && ["orders", "notifications", "saved", "profile"].includes(page))
    return (
      <main className="subpage listing-page">
        <PageIntro title={title} copy={copy} />
        {session.ready && <SignInPrompt />}
        {page === "profile" && (
          <>
            <div className="settings-grid">
              <HelpLink open={() => setPage("help")} />
            </div>
            <BusinessNote />
          </>
        )}
      </main>
    );
  return (
    <main className="subpage listing-page">
      <PageIntro title={title} copy={copy} />
      {page === "explore" && <Explore open={openRestaurant} />}
      {page === "orders" && (
        <Orders
          open={(reference) => route.navigate("orders", reference)}
          explore={() => setPage("explore")}
          openCart={() => setPage("cart")}
        />
      )}
      {page === "notifications" && (
        <News news={news} open={(reference) => route.navigate("orders", reference)} />
      )}
      {page === "help" && <Help />}
      {page === "offers" && (
        <Offers open={openRestaurant} explore={() => setPage("explore")} />
      )}
      {page === "saved" && <Saved open={openRestaurant} explore={() => setPage("explore")} />}
      {page === "profile" && (
        <>
          <div className="settings-grid">
            {accountSections.map(([Icon, section, text]) => (
              <button key={section} onClick={() => route.navigate("profile", section)}>
                <Icon size={21} />
                <span>
                  <b>{section}</b>
                  <small>{text}</small>
                </span>
                <ChevronRight size={17} />
              </button>
            ))}
            <HelpLink open={() => setPage("help")} />
          </div>
          <BusinessNote />
        </>
      )}
    </main>
  );
}

function HelpLink({ open }: { open: () => void }) {
  return (
    <button onClick={open}>
      <CircleHelp size={21} />
      <span>
        <b>Help</b>
        <small>Common questions</small>
      </span>
      <ChevronRight size={17} />
    </button>
  );
}

/** Restaurants and companies are run from the desktop app. */
function BusinessNote() {
  return (
    <p className="mt-8 max-w-[60ch] text-sm leading-relaxed text-muted-foreground">
      Want to list your restaurant, or have an invitation code from a restaurant or company? Use the
      DumaBuy app for Windows and sign in with this same account.
    </p>
  );
}

function Cart({
  explore,
  checkOut,
  unpaid,
  changed,
  pay,
}: {
  explore: () => void;
  checkOut: () => void;
  unpaid?: OpenOrder;
  changed: () => void;
  pay: (reference: string) => void;
}) {
  const [changing, setChanging] = useState("");
  const commerce = useCommerce();
  const { cart } = commerce;
  const session = useSession();
  const toast = useToast();
  const setQuantity = (id: CartLine["id"], quantity: number) =>
    cart
      .quantity(id, quantity)
      .catch((error) => toast(error instanceof Error ? error.message : "Try again."));
  /** Opens a line's dish on its choices, when it is still on the menu. */
  const change = (line: CartLine) => {
    const item = cart.menu?.categories
      .flatMap((category) => category.items)
      .find((one) => one.id === line.itemId && one.orderable_now);
    return item && cart.menu && cart.from
      ? () => commerce.setDish({ ...dishOf(item, cart.menu!, cart.from!), line })
      : undefined;
  };
  return (
    <main className="subpage narrow-page">
      <Button variant="outline" size="action" className="back-link" onClick={explore}>
        <ArrowLeft size={16} /> Continue browsing
      </Button>
      <PageIntro title="Your cart" />
      {!cart.lines.length && cart.error ? (
        <Failed error={cart.error} retry={cart.reload} />
      ) : !cart.lines.length && (!session.ready || cart.loading) ? (
        <CartSkeleton />
      ) : !cart.lines.length && unpaid ? (
        // Placing an order empties the cart, paid or not.
        <div className="empty-state">
          <ShoppingBag size={42} />
          <h2>Your order isn’t paid yet</h2>
          <p>
            Your {kwacha(unpaid.total_minor)} order from {unpaid.restaurant.name} is placed and
            waiting for payment.
          </p>
          <Button size="pill" onClick={() => pay(unpaid.reference)}>Pay now</Button>{" "}
          <Button size="pill" onClick={() => setChanging(unpaid.reference)}>Change my order</Button>
        </div>
      ) : !cart.lines.length ? (
        <div className="empty-state">
          <ShoppingBag size={42} />
          <h2>Your cart is empty</h2>
          <p>Add something delicious from a nearby restaurant.</p>
          <Button size="pill" onClick={explore}>Explore restaurants</Button>
        </div>
      ) : (
        <div className="checkout-layout">
          <section className="cart-items">
            {cart.lines.map((line) => (
              <article key={line.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {line.image ? <img src={line.image} alt="" /> : <span className={cart.menuLoading ? "skeleton" : undefined} />}
                <div>
                  <small>{cart.from?.name}</small>
                  <h3>{line.name}</h3>
                  <p>{[line.options, line.instructions].filter(Boolean).join(" · ")}</p>
                  {line.refusal ? (
                    <p className="form-error">{line.refusal}</p>
                  ) : (
                    line.price !== null && <b>{kwacha(line.price * line.quantity)}</b>
                  )}
                  {change(line) && (
                    <Button variant="link" className="live-link mt-1 h-auto px-0 py-0" onClick={change(line)}>
                      Change
                    </Button>
                  )}
                </div>
                <div className="quantity">
                  <Button variant="ghost" size="icon"
                    aria-label={`Remove one ${line.name}`}
                    disabled={cart.busy}
                    onClick={() => setQuantity(line.id, line.quantity - 1)}
                  >
                    <Minus size={15} />
                  </Button>
                  <span>{line.quantity}</span>
                  <Button variant="ghost" size="icon"
                    aria-label={`Add one ${line.name}`}
                    disabled={cart.busy || line.quantity >= MOST}
                    onClick={() => setQuantity(line.id, line.quantity + 1)}
                  >
                    <Plus size={15} />
                  </Button>
                </div>
              </article>
            ))}
          </section>
          <OrderSummary checkOut={checkOut} />
        </div>
      )}
      {changing && (
        <ChangeOrder
          reference={changing}
          close={() => setChanging("")}
          changed={() => {
            setChanging("");
            changed();
          }}
        />
      )}
    </main>
  );
}

/** The cart's outline while it is being read. */
function CartSkeleton() {
  return (
    <div role="status" aria-label="Loading your cart" className="checkout-layout">
      <div className="cart-items">
        {[0, 1, 2].map((row) => (
          <article key={row}>
            <span className="skeleton" />
            <div className="flex flex-col gap-2.5">
              <div className="skeleton h-3 w-16" />
              <div className="skeleton h-4 w-3/4" />
              <div className="skeleton h-4 w-24" />
            </div>
            <div className="skeleton h-9 w-24 max-md:col-start-2" />
          </article>
        ))}
      </div>
      <SummarySkeleton />
    </div>
  );
}

function CheckoutSkeleton() {
  return (
    <div role="status" aria-label="Loading checkout" className="checkout-layout">
      <div className="form-panel max-w-none! p-6!">
        <div className="flex flex-col gap-4">
          <div className="skeleton h-4 w-32" />
          <div className="skeleton h-12" />
          <div className="skeleton h-4 w-32" />
          <div className="skeleton h-24" />
          <div className="skeleton h-14" />
          <div className="skeleton h-14" />
          <div className="skeleton h-12 rounded-full!" />
        </div>
      </div>
      <SummarySkeleton />
    </div>
  );
}

function SummarySkeleton() {
  return (
    <div className="order-summary">
      <div className="flex-col gap-4">
        <div className="skeleton h-6 w-40" />
        <div className="skeleton h-10" />
        <div className="skeleton h-4" />
        <div className="skeleton h-4" />
        <div className="skeleton h-4" />
        <div className="skeleton h-12 rounded-full!" />
      </div>
    </div>
  );
}

function SignInPrompt() {
  const session = useSession();
  return (
    <div className="empty-state live-prompt">
      <UserRound size={30} strokeWidth={1.5} />
      <h2>Sign in to your account</h2>
      <p>{session.problem?.message ?? "Keep your details and check out faster."}</p>
      <Button size="pill" onClick={() => session.openAuth("login")}>Sign in</Button>{" "}
      <Button size="pill" onClick={() => session.openAuth("register")}>Create an account</Button>
    </div>
  );
}

function OrderSummary({ checkOut }: { checkOut: () => void }) {
  const { address, cart } = useCommerce();
  const { subtotal, fee, total, problem, channel } = cart;
  const session = useSession();
  const toast = useToast();
  const [choosing, setChoosing] = useState(false);
  const [timing, setTiming] = useState(false);
  const { from, when } = cart;
  const pickup = channel === "pickup";
  return (
    <aside className="order-summary">
      <h2>Order summary</h2>
      <div role="group" aria-label="Delivery or pickup" className="gap-2">
        {(["delivery", "pickup"] as const).map((one) => (
          <Toggle
            key={one}
            className={`${chip} flex-1`}
            pressed={channel === one}
            disabled={cart.busy}
            onPressedChange={() =>
              cart
                .setChannel(one)
                .catch((error) => toast(error instanceof Error ? error.message : "Try again."))
            }
          >
            {one === "delivery" ? "Delivery" : "Pickup"}
          </Toggle>
        ))}
      </div>
      <div className="gap-4">
        <span>
          {pickup
            ? `Pick up from ${cart.from?.name}`
            : address
              ? `Deliver to ${placeText(address)}`
              : "No delivery address"}
        </span>
        {!pickup && (
          <Button variant="link" className="live-link h-auto px-0 py-0" onClick={() => setChoosing(true)}>
            {address ? "Change" : "Add"}
          </Button>
        )}
      </div>
      <div className="gap-4">
        <span>{when ? `For ${timeLabel(when)}` : "As soon as possible"}</span>
        {(cart.menu?.branch.accepts_scheduled_orders || when) && (
          <Button variant="link" className="live-link h-auto px-0 py-0" onClick={() => setTiming(true)}>
            {when ? "Change" : "Choose a time"}
          </Button>
        )}
      </div>
      <div>
        <span>Subtotal</span>
        <b>{subtotal === null ? "–" : kwacha(subtotal)}</b>
      </div>
      {!pickup && (
        <div>
          <span>Delivery fee</span>
          <b>{fee === null ? "–" : fee ? kwacha(fee) : "Free"}</b>
        </div>
      )}
      <CouponBox />
      <div className="summary-total">
        <span>Total</span>
        <strong>{total === null ? "–" : kwacha(total)}</strong>
      </div>
      {problem && <p className="form-error">{problem}</p>}
      {session.user ? (
        <Button
          size="pill"
          disabled={cart.busy || Boolean(problem) || (!pickup && !address) || !cart.ready}
          onClick={checkOut}
        >
          Check out
        </Button>
      ) : (
        session.ready && (
          <Button size="pill" onClick={() => session.openAuth("login")}>
            Sign in to check out
          </Button>
        )
      )}
      {timing && from && (
        <TimeDialog
          branch={`catalog/restaurants/${from.slug}/branches/${from.branchId}`}
          channel={channel}
          value={when}
          choose={cart.setWhen}
          close={() => setTiming(false)}
        />
      )}
      {choosing && (
        <Dialog title="Where should we deliver?" close={() => setChoosing(false)}>
          <AddressBook chosen={() => setChoosing(false)} />
        </Dialog>
      )}
    </aside>
  );
}

function DumaApp() {
  useOldLinks();
  const route = useRoute();
  const commerce = useCommerce();
  const cart = commerce.cart.lines.reduce((sum, line) => sum + line.quantity, 0);
  const page = route.page as CustomerPage;
  const { latest, open: orders, reload: readOrders } = useOpenOrders(`${route.page}/${route.section}`);
  const news = useNews(latest);
  const setPage = (next: CustomerPage) => route.navigate(next);
  const [panel, setPanel] = useState(false);
  const openRestaurant = (slug: string) => route.navigate("restaurant", slug);
  return (
    <div className="app duma">
      <Header cart={cart} news={news.unread} orders={orders.length} page={page} setPage={setPage} openPanel={() => setPanel(true)} />
      {page === "home" ? (
        <CustomerHome openRestaurant={openRestaurant} explore={() => setPage("explore")} />
      ) : (
        <CustomerSubPage
          page={page}
          setPage={setPage}
          openRestaurant={openRestaurant}
          unpaid={orders.find((order) => order.status === "awaiting_payment")}
          news={news}
          readOrders={readOrders}
        />
      )}
      <BottomNav orders={orders.length} page={page} setPage={setPage} />
      <AccountPanel
        open={panel}
        close={() => setPanel(false)}
        goProfile={(section) => {
          setPanel(false);
          route.navigate("profile", section);
        }}
        goHelp={() => {
          setPanel(false);
          setPage("help");
        }}
      />
      {commerce.dish && <ProductDetails key={commerce.dish.line?.id ?? commerce.dish.item.id} />}
      <AuthDialog />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <SessionProvider>
        <CommerceProvider>
          <DumaApp />
        </CommerceProvider>
      </SessionProvider>
    </ToastProvider>
  );
}
