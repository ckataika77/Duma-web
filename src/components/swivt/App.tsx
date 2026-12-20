"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import { MOST, type CartLine } from "./cart";
import { CommerceProvider, useCommerce } from "./Commerce";
import { ProductDetails } from "./ProductDetails";
import { useRoute } from "./navigation";
import { AccountSettings } from "./live/Account";
import { AddressBook } from "./live/Addresses";
import { AuthDialog } from "./live/AuthDialog";
import { CustomerHome } from "./live/Home";
import { kwacha, NotYet, ToastProvider, useToast } from "./live/kit";
import { SessionProvider, useSession } from "./live/Session";
import { chip, dishOf, Explore, RestaurantPage, Saved } from "./live/Storefront";
import { placeText } from "./places";
import { AccountPanel, BottomNav, Header, type CustomerPage } from "./shell";
import { Dialog } from "./Dialog";
import {
  ArrowLeft,
  ChevronRight,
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
  orders: ["Your orders", "Track a delivery or bring back an old favourite."],
  offers: ["Offers", "Promotions from restaurants on DumaBuy."],
  saved: ["Saved restaurants", "Your shortcuts to the places you love."],
  profile: ["Your account", "Your details, addresses and devices."],
};
const accountSections: [LucideIcon, string, string][] = [
  [MapPin, "Addresses", "Where your food goes"],
  [Settings, "Account settings", "Name, email, phone, password and devices"],
];

function CustomerSubPage({
  page,
  setPage,
  openRestaurant,
}: {
  page: Exclude<CustomerPage, "home">;
  setPage: (v: CustomerPage) => void;
  openRestaurant: (slug: string) => void;
}) {
  const route = useRoute();
  const session = useSession();
  if (page === "restaurant")
    return (
      <RestaurantPage key={route.section} slug={route.section} back={() => setPage("explore")} />
    );
  if (page === "cart") return <Cart explore={() => setPage("explore")} />;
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
  if (!session.user && (page === "orders" || page === "saved" || page === "profile"))
    return (
      <main className="subpage listing-page">
        <PageIntro title={title} copy={copy} />
        {session.ready && <SignInPrompt />}
        {page === "profile" && <BusinessNote />}
      </main>
    );
  return (
    <main className="subpage listing-page">
      <PageIntro title={title} copy={copy} />
      {page === "explore" && <Explore open={openRestaurant} />}
      {page === "orders" && (
        <NotYet title="Ordering isn’t open yet">
          Your orders will appear here once restaurants can take them on DumaBuy.
        </NotYet>
      )}
      {page === "offers" && (
        <NotYet title="No offers yet">
          Restaurant promotions will appear here once they’re available.
        </NotYet>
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
          </div>
          <BusinessNote />
        </>
      )}
    </main>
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

function Cart({ explore }: { explore: () => void }) {
  const commerce = useCommerce();
  const { cart } = commerce;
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
      {!cart.lines.length ? (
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
                {line.image ? <img src={line.image} alt="" /> : <span />}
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
          <OrderSummary />
        </div>
      )}
    </main>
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

function OrderSummary() {
  const { address, cart } = useCommerce();
  const { subtotal, fee, total, problem, channel } = cart;
  const session = useSession();
  const toast = useToast();
  const [choosing, setChoosing] = useState(false);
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
      <div className="summary-total">
        <span>Total</span>
        <strong>{total === null ? "–" : kwacha(total)}</strong>
      </div>
      {problem && <p className="form-error">{problem}</p>}
      {session.ready && !session.user && (
        <Button size="pill" onClick={() => session.openAuth("login")}>
          Sign in to check out
        </Button>
      )}
      <small>Ordering isn’t open yet, so you can’t check out for now.</small>
      {choosing && (
        <Dialog title="Where should we deliver?" close={() => setChoosing(false)}>
          <AddressBook chosen={() => setChoosing(false)} />
        </Dialog>
      )}
    </aside>
  );
}

function DumaApp() {
  const route = useRoute();
  const commerce = useCommerce();
  const cart = commerce.cart.lines.reduce((sum, line) => sum + line.quantity, 0);
  const page = route.page as CustomerPage;
  const setPage = (next: CustomerPage) => route.navigate(next);
  const [panel, setPanel] = useState(false);
  const openRestaurant = (slug: string) => route.navigate("restaurant", slug);
  return (
    <div className="app duma">
      <Header cart={cart} page={page} setPage={setPage} openPanel={() => setPanel(true)} />
      {page === "home" ? (
        <CustomerHome openRestaurant={openRestaurant} explore={() => setPage("explore")} />
      ) : (
        <CustomerSubPage page={page} setPage={setPage} openRestaurant={openRestaurant} />
      )}
      <BottomNav page={page} setPage={setPage} />
      <AccountPanel
        open={panel}
        close={() => setPanel(false)}
        goProfile={(section) => {
          setPanel(false);
          route.navigate("profile", section);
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
