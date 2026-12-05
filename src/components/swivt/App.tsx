"use client";

import { lazy, Suspense, useState } from "react";
import { CommerceProvider, useCommerce, type Dish } from "./Commerce";
import { ProductDetails } from "./ProductDetails";
import {
  BookingCentre,
  CateringPackages,
  DeliveryContact,
  OnboardingPreview,
  OrderDetails,
  PartnerSetup,
  ReferralPage,
} from "./JourneyPages";
import { useDemoRoute } from "./navigation";
import {
  Header,
  Mark,
  Ticket,
  UtilitySheet,
  WorkspaceSwitcher,
  type CustomerPage,
  type Workspace,
} from "./shell";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
const OperationsPage = lazy(() => import("./OperationsPages"));
const operationsPages = [
  "Finance",
  "Billing",
  "Payouts",
  "Team",
  "Members",
  "Permissions",
  "Promotions",
  "Branches",
  "Locations",
  "Reviews",
  "Reports",
  "Delivery zones",
  "Group orders",
  "Verification",
  "Refunds",
  "Complaints",
  "Audit logs",
  "Integrations",
  "Institutions",
  "Catering partners",
  "Suppliers",
];
import {
  AccountPage,
  Dialog,
  QuoteDialog,
  RiderDelivery,
  RiderSecondary,
  WorkspaceSecondary,
} from "./SecondaryPages";
import {
  ArrowRight,
  BarChart3,
  Bell,
  Bike,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  Compass,
  CreditCard,
  Heart,
  Home,
  LayoutDashboard,
  MapPin,
  Menu,
  MessageCircle,
  Minus,
  Navigation,
  PackageCheck,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  TrendingUp,
  UserRound,
  UsersRound,
  UtensilsCrossed,
  WalletCards,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";

const restaurants = [
  {
    name: "Basil & Bloom",
    cuisine: "Modern African · Healthy",
    rating: "4.9",
    time: "20–30 min",
    fee: "MWK 1,500",
    image:
      "https://images.unsplash.com/photo-1515003197210-e0cd71810b5f?auto=format&fit=crop&w=900&q=85",
    tag: "Top rated",
  },
  {
    name: "Kaya Kitchen",
    cuisine: "Malawian · Grills",
    rating: "4.8",
    time: "25–35 min",
    fee: "MWK 1,200",
    image:
      "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=85",
    tag: "Popular",
  },
  {
    name: "Copper Pot",
    cuisine: "Indian · Vegetarian",
    rating: "4.7",
    time: "30–40 min",
    fee: "MWK 0",
    image:
      "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=900&q=85",
    tag: "Free delivery",
  },
  {
    name: "The Grain Table",
    cuisine: "Bowls · Mediterranean",
    rating: "4.9",
    time: "15–25 min",
    fee: "MWK 1,000",
    image:
      "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=900&q=85",
    tag: "New",
  },
];

const meals = [
  {
    name: "Flame-grilled chicken bowl",
    place: "Kaya Kitchen",
    price: 12500,
    image:
      "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=700&q=85",
  },
  {
    name: "Garden harvest plate",
    place: "Basil & Bloom",
    price: 9800,
    image:
      "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=700&q=85",
  },
  {
    name: "Butter masala & naan",
    place: "Copper Pot",
    price: 14000,
    image:
      "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=700&q=85",
  },
];

const workspaceCopy: Record<
  Exclude<Workspace, "customer">,
  { eyebrow: string; title: string; subtitle: string }
> = {
  restaurant: {
    eyebrow: "Tuesday 18 June",
    title: "Today at Basil & Bloom",
    subtitle: "48 orders so far, 12% ahead of last Tuesday",
  },
  rider: {
    eyebrow: "Delivery partner",
    title: "Your shift",
    subtitle: "Demand is high around City Centre for the next 45 minutes",
  },
  admin: {
    eyebrow: "Tuesday 18 June · Malawi",
    title: "Platform overview",
    subtitle: "Orders, partners and delivery health across every city",
  },
  institution: {
    eyebrow: "Acme Malawi workspace",
    title: "Team meals at Acme Malawi",
    subtitle: "Plan, approve and pay for meals across both offices",
  },
  catering: {
    eyebrow: "SWIVT Gather",
    title: "Plan an event menu",
    subtitle: "Compare caterers, request quotes and track bookings for 10 to 1,000 guests",
  },
};

function RestaurantCard({
  item,
  onOpen,
}: {
  item: (typeof restaurants)[number];
  onOpen: () => void;
}) {
  const commerce = useCommerce();
  const liked = commerce.saved.includes(item.name);
  const freeDelivery = item.fee === "MWK 0";
  return (
    <article
      className="group flex cursor-pointer flex-col gap-3 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      role="link"
      tabIndex={0}
      aria-label={`View ${item.name}`}
      onKeyDown={(event) => {
        if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          commerce.setRestaurant(item);
          onOpen();
        }
      }}
      onClick={() => {
        commerce.setRestaurant(item);
        onOpen();
      }}
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-muted">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.image}
          alt=""
          className="size-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.02]"
        />
        <button
          className="absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-background/90 text-foreground transition-colors duration-150 hover:bg-background"
          onClick={(event) => {
            event.stopPropagation();
            commerce.toggleSaved(item.name);
          }}
          aria-label={`${liked ? "Unsave" : "Save"} ${item.name}`}
          aria-pressed={liked}
        >
          <Heart
            className={liked ? "size-4 text-brand" : "size-4"}
            strokeWidth={1.5}
            fill={liked ? "currentColor" : "none"}
          />
        </button>
      </div>
      <div className="flex flex-col gap-1 px-0.5">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-[15px] font-medium">{item.name}</h3>
          <span className="flex items-center gap-1 text-[13px] tabular-nums">
            <Star className="size-3.5" strokeWidth={1.5} fill="currentColor" />
            {item.rating}
          </span>
        </div>
        <p className="text-[13px] text-muted-foreground">{item.cuisine}</p>
        <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
          <Clock3 className="size-3.5" strokeWidth={1.5} />
          <span className="tabular-nums">{item.time}</span>
          <span aria-hidden>·</span>
          <span className={freeDelivery ? "text-foreground" : ""}>
            {freeDelivery ? "Free delivery" : `${item.fee} delivery`}
          </span>
        </p>
      </div>
    </article>
  );
}

function SectionHead({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <h2 className="text-2xl font-medium">{title}</h2>
      {action && (
        <Button variant="ghost" className="-mr-2.5 gap-1.5 text-muted-foreground" onClick={onAction}>
          {action}
          <ArrowRight className="size-4" strokeWidth={1.5} />
        </Button>
      )}
    </div>
  );
}

function CustomerHome({
  addToCart,
  setPage,
}: {
  addToCart: (dish: Dish) => void;
  setPage: (v: CustomerPage) => void;
}) {
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [choosingLocation, setChoosingLocation] = useState(false);
  const commerce = useCommerce();
  const findFood = () => {
    commerce.setSearch(query);
    setPage("explore");
  };
  const categoryRestaurants = restaurants.filter(
    (item) =>
      category === "All" ||
      (category === "Healthy"
        ? /Healthy|Bowls/.test(item.cuisine)
        : category === "Local favourites"
          ? /African|Malawian/.test(item.cuisine)
          : category === "Asian"
            ? /Indian/.test(item.cuisine)
            : false),
  );
  const categories = ["All", "Local favourites", "Burgers", "Healthy", "Pizza", "Asian", "Desserts"];
  return (
    <main className="pb-24 md:pb-16">
      <section className="mx-auto grid max-w-[1320px] items-center gap-10 px-6 pt-10 pb-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16 lg:px-8 lg:pt-12">
        <div className="flex flex-col gap-6">
          <h1 className="text-[40px] leading-[1.06] font-medium tracking-[-0.02em] text-balance lg:text-[56px] lg:tracking-[-0.03em]">
            Lilongwe’s kitchens, at your door in about 24 minutes
          </h1>
          <p className="max-w-[34rem] text-lg leading-7 text-muted-foreground">
            Order from neighbourhood favourites and new places nearby, then follow your rider from
            the pass to your gate.
          </p>
          <form
            className="flex max-w-[34rem] gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              findFood();
            }}
          >
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                strokeWidth={1.5}
              />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search dishes or restaurants"
                aria-label="Search dishes or restaurants"
                className="h-12 rounded-lg bg-card pl-10 text-[15px]"
              />
            </div>
            <Button type="submit" className="h-12 rounded-lg px-5 text-[15px]">
              Find food
            </Button>
          </form>
          <button
            className="flex w-fit items-center gap-2 text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground"
            onClick={() => setChoosingLocation(true)}
          >
            <MapPin className="size-4" strokeWidth={1.5} />
            Deliver to
            <span className="text-foreground">{commerce.location}</span>
            <ChevronDown className="size-4" strokeWidth={1.5} />
          </button>
        </div>
        <div className="relative overflow-hidden rounded-2xl bg-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/swivt-feast.png"
            alt="Jollof rice, grilled chicken, salads and flatbreads on a shared table"
            className="aspect-[5/4] w-full object-cover lg:aspect-[6/5]"
          />
          <div className="absolute bottom-4 left-4 flex items-center gap-3 rounded-xl bg-background/95 px-4 py-3 shadow-[0_8px_24px_rgba(28,26,23,0.12)]">
            <Clock3 className="size-4 text-muted-foreground" strokeWidth={1.5} />
            <span className="flex flex-col leading-tight">
              <span className="text-xs text-muted-foreground">Average delivery this week</span>
              <span className="text-sm font-medium tabular-nums">24 min</span>
            </span>
          </div>
        </div>
      </section>
      {choosingLocation && (
        <Dialog title="Where should we deliver?" close={() => setChoosingLocation(false)}>
          <div className="selection-options">
            {commerce.addresses.map((item) => (
              <button
                key={item.address}
                onClick={() => {
                  commerce.setLocation(item.address);
                  setChoosingLocation(false);
                }}
              >
                <span>
                  <b>{item.label}</b>
                  <br />
                  {item.address}
                </span>
                {commerce.location === item.address ? (
                  <Check size={16} strokeWidth={1.5} />
                ) : (
                  <MapPin size={16} strokeWidth={1.5} />
                )}
              </button>
            ))}
          </div>
        </Dialog>
      )}

      <div className="mx-auto flex max-w-[1320px] flex-col gap-12 px-6 lg:px-8">
        <div className="-mx-6 flex gap-2 overflow-x-auto px-6 lg:mx-0 lg:px-0" role="tablist" aria-label="Cuisine">
          {categories.map((item) => (
            <Button
              key={item}
              role="tab"
              aria-selected={category === item}
              variant={category === item ? "default" : "outline"}
              className="h-9 shrink-0 rounded-full px-4 font-normal"
              onClick={() => setCategory(item)}
            >
              {item}
            </Button>
          ))}
        </div>

        <section className="flex flex-col gap-5">
          <SectionHead title="Popular around Lilongwe" action="See all" onAction={() => setPage("explore")} />
          <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {categoryRestaurants.map((item) => (
              <RestaurantCard key={item.name} item={item} onOpen={() => setPage("restaurant")} />
            ))}
          </div>
          {!categoryRestaurants.length && (
            <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-border p-8">
              <UtensilsCrossed className="size-5 text-muted-foreground" strokeWidth={1.5} />
              <p className="text-sm text-muted-foreground">
                No {category.toLowerCase()} restaurants deliver to this area yet
              </p>
              <Button variant="outline" onClick={() => setCategory("All")}>
                Show all restaurants
              </Button>
            </div>
          )}
        </section>

        <section className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-border bg-card p-6 sm:flex-row sm:items-center lg:px-8 lg:py-7">
          <div className="flex flex-col gap-2">
            <p className="text-sm text-muted-foreground">SWIVT week · until Friday</p>
            <h2 className="text-2xl font-medium">20% off lunch at selected kitchens</h2>
            <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              Add code <Ticket>SWIVTLUNCH</Ticket> at checkout before 3 PM
            </p>
          </div>
          <Button variant="outline" className="h-10 gap-1.5 px-4" onClick={() => setPage("offers")}>
            See all offers
            <ArrowRight className="size-4" strokeWidth={1.5} />
          </Button>
        </section>

        <section className="flex flex-col gap-5">
          <SectionHead title="Quick picks" action="Browse menu" onAction={() => setPage("restaurant")} />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {meals.map((meal) => (
              <article
                className="grid grid-cols-[96px_1fr_auto] items-center gap-4 rounded-xl border border-border bg-card p-3"
                key={meal.name}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={meal.image} alt="" className="size-24 rounded-lg object-cover" />
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="text-xs text-muted-foreground">{meal.place}</span>
                  <h3 className="text-[15px] leading-5 font-medium">{meal.name}</h3>
                  <span className="text-sm tabular-nums">MWK {meal.price.toLocaleString()}</span>
                </div>
                <Button
                  variant="outline"
                  size="icon-lg"
                  className="rounded-lg"
                  onClick={() => addToCart(meal)}
                  aria-label={`Add ${meal.name}`}
                >
                  <Plus className="size-4" strokeWidth={1.5} />
                </Button>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

function PageIntro({ kicker, title, copy }: { kicker: string; title: string; copy: string }) {
  return (
    <div className="page-intro">
      <span className="section-kicker">{kicker}</span>
      <h1>{title}</h1>
      <p>{copy}</p>
    </div>
  );
}

function CustomerSubPage({
  page,
  setPage,
  cart,
}: {
  page: Exclude<CustomerPage, "home">;
  setPage: (v: CustomerPage) => void;
  cart: number;
}) {
  const [menuCategory, setMenuCategory] = useState("Popular");
  const [exploreFilter, setExploreFilter] = useState("");
  const [cuisine, setCuisine] = useState("");
  const [discoveryView, setDiscoveryView] = useState("list");
  const [notice, setNotice] = useState("");
  const [promo, setPromo] = useState("");
  const accountRoute = useDemoRoute();
  const accountSections = [
    "Addresses",
    "Payment methods",
    "SWIVT rewards",
    "Notifications",
    "Help & support",
    "Account settings",
    "Refer a friend",
  ];
  const accountSection = accountSections.includes(accountRoute.section) ? accountRoute.section : "";
  const setAccountSection = (section: string) =>
    accountRoute.navigate("customer", "profile", section);
  const [historyRestaurant, setHistoryRestaurant] = useState("");
  const [onboarding, setOnboarding] = useState(false);
  const [contact, setContact] = useState("");
  const commerce = useCommerce();
  const restaurant = commerce.restaurant || restaurants[0];
  const visibleRestaurants = restaurants.filter(
    (item) =>
      `${item.name} ${item.cuisine}`.toLowerCase().includes(commerce.search.toLowerCase()) &&
      (!cuisine || item.cuisine.includes(cuisine)) &&
      (exploreFilter === "Under 30 min"
        ? parseInt(item.time) < 30
        : exploreFilter === "Free delivery"
          ? item.tag === "Free delivery"
          : exploreFilter === "Rating 4.8+"
            ? Number(item.rating) >= 4.8
            : true),
  );
  const menuDishes = [
    { ...meals[1], place: restaurant.name, category: "Plant-based" },
    { ...meals[0], place: restaurant.name, category: "Grills" },
    { ...meals[2], place: restaurant.name, category: "Bowls & plates" },
    {
      name: "Fresh ginger & lime cooler",
      place: restaurant.name,
      price: 3500,
      image: meals[1].image,
      category: "Drinks",
    },
  ].filter((dish) => menuCategory === "Popular" || dish.category === menuCategory);
  const notify = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 1800);
  };
  if (page === "profile" && accountSection) {
    if (accountSection === "Refer a friend")
      return <ReferralPage back={() => setAccountSection("")} />;
    return (
      <AccountPage
        key={accountSection}
        section={accountSection}
        back={() => setAccountSection("")}
      />
    );
  }
  if (page === "restaurant") {
    return (
      <main className="subpage">
        <button className="back-link" onClick={() => setPage("home")}>
          <ChevronRight size={17} /> Back to discovery
        </button>
        <section className="restaurant-cover">
          <img src={restaurant.image} alt={`${restaurant.name} dishes`} />
          <div>
            <span className="image-tag">Top rated</span>
            <h1>{restaurant.name}</h1>
            <p>{restaurant.cuisine} · Open until 9 PM</p>
            <div className="restaurant-facts">
              <span>
                <Star size={15} fill="currentColor" /> {restaurant.rating} (340+)
              </span>
              <span>
                <Clock3 size={15} /> {restaurant.time}
              </span>
              <span>
                <Bike size={15} /> {restaurant.fee}
              </span>
            </div>
          </div>
        </section>
        <div className="menu-layout">
          <aside className="menu-categories">
            {["Popular", "Bowls & plates", "Grills", "Plant-based", "Drinks"].map((item) => (
              <button
                className={menuCategory === item ? "active" : ""}
                onClick={() => setMenuCategory(item)}
                key={item}
              >
                {item}
              </button>
            ))}
          </aside>
          <section className="menu-list">
            <PageIntro
              kicker="Most loved"
              title={menuCategory === "Popular" ? "Popular dishes" : menuCategory}
              copy={`Freshly prepared favourites from the ${restaurant.name} kitchen.`}
            />
            <div className="menu-items">
              {menuDishes.map((meal, i) => (
                <article className="menu-item" key={`${meal.name}-${i}`}>
                  <div>
                    <span>{i === 0 ? "Bestseller" : "Chef’s choice"}</span>
                    <h3>{meal.name}</h3>
                    <p>Seasonal ingredients, signature sauces and a side of fresh garden salad.</p>
                    <b>MWK {meal.price.toLocaleString()}</b>
                  </div>
                  <div>
                    <img src={meal.image} alt="" />
                    <button
                      onClick={() => {
                        commerce.setDish(meal);
                      }}
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
        {notice && (
          <div className="toast">
            <Check size={17} /> {notice}
            <button onClick={() => setPage("cart")}>View cart</button>
          </div>
        )}
      </main>
    );
  }

  if (page === "cart" || page === "checkout") {
    const isCheckout = page === "checkout";
    return (
      <main className="subpage narrow-page">
        <button className="back-link" onClick={() => setPage(isCheckout ? "cart" : "home")}>
          <ChevronRight size={17} /> {isCheckout ? "Back to cart" : "Continue browsing"}
        </button>
        <PageIntro
          kicker={isCheckout ? "One last step" : "Your order"}
          title={isCheckout ? "Checkout" : "Your cart"}
          copy={
            isCheckout
              ? "Confirm where and how you’d like your order delivered"
              : "Your favourite dishes, with every detail just right."
          }
        />
        {cart === 0 ? (
          <div className="empty-state">
            <ShoppingBag size={42} />
            <h2>Your cart is waiting</h2>
            <p>Add something delicious from a nearby restaurant.</p>
            <button onClick={() => setPage("explore")}>Explore restaurants</button>
          </div>
        ) : (
          <div className="checkout-layout">
            <section>
              {isCheckout ? (
                <>
                  <CheckoutBlock
                    icon={MapPin}
                    title="Delivery address"
                    text="Mwayi Avenue, Area 10 · Lilongwe"
                    action="Change"
                  />
                  <CheckoutBlock
                    icon={Clock3}
                    title="Delivery time"
                    text="As soon as possible · 20–30 min"
                    action="Schedule"
                  />
                  <CheckoutBlock
                    icon={CreditCard}
                    title="Payment"
                    text="Airtel Money · •••• 2841"
                    action="Change"
                  />
                  <label className="instruction-box">
                    <span>Delivery instructions</span>
                    <textarea placeholder="Gate code, landmark or special instructions" />
                  </label>
                </>
              ) : (
                <div className="cart-items">
                  {commerce.lines.map((line) => (
                    <article key={line.id}>
                      <img src={line.image} alt="" />
                      <div>
                        <small>{line.place}</small>
                        <h3>{line.name}</h3>
                        <p>
                          {line.options}
                          {line.instructions && ` · ${line.instructions}`}
                        </p>
                        <b>MWK {line.price.toLocaleString()}</b>
                      </div>
                      <div className="quantity">
                        <button
                          aria-label={`Remove one ${line.name}`}
                          onClick={() => commerce.quantity(line.id, line.quantity - 1)}
                        >
                          <Minus size={15} />
                        </button>
                        <span>{line.quantity}</span>
                        <button
                          aria-label={`Add one ${line.name}`}
                          onClick={() => commerce.quantity(line.id, line.quantity + 1)}
                        >
                          <Plus size={15} />
                        </button>
                      </div>
                    </article>
                  ))}
                  <label className="promo-input">
                    <input
                      value={promo}
                      onChange={(event) => setPromo(event.target.value)}
                      placeholder="Promo or voucher code"
                    />
                    <button
                      onClick={() => {
                        const code = promo.trim().toUpperCase();
                        if (
                          ["SWIVTLUNCH", "FREEWEEKEND", "WELCOME5", "REWARD2500"].includes(code)
                        ) {
                          commerce.setDiscountCode(code);
                          notify(`${code} applied to your total`);
                        } else {
                          notify("That code isn’t available. Try SWIVTLUNCH.");
                        }
                      }}
                    >
                      Apply
                    </button>
                  </label>
                </div>
              )}
            </section>
            <OrderSummary
              cart={cart}
              action={isCheckout ? "Place demo order" : "Continue to checkout"}
              onAction={() => {
                if (isCheckout) {
                  commerce.placeOrder();
                }
                setPage(isCheckout ? "tracking" : "checkout");
              }}
            />
          </div>
        )}
        {notice && (
          <div className="toast">
            <Check size={17} /> {notice}
          </div>
        )}
      </main>
    );
  }

  if (page === "tracking") {
    return (
      <main className="tracking-page">
        <div className="tracking-map">
          <div className="map-road r1" />
          <div className="map-road r2" />
          <div className="map-road r3" />
          <div className="track-pin restaurant-pin">
            <Store size={18} />
          </div>
          <div className="track-pin home-pin">
            <Home size={18} />
          </div>
          <div className="rider-pin">
            <Bike size={18} />
          </div>
          <div className="eta-card">
            <small>Estimated arrival</small>
            <strong>12:42 PM</strong>
            <span>18 minutes away</span>
          </div>
        </div>
        <aside className="tracking-panel">
          <button className="back-link" onClick={() => setPage("orders")}>
            <ChevronRight size={17} /> All orders
          </button>
          <span className="status-pill">On the way</span>
          <h1>Your order is moving</h1>
          <p>Chikondi has collected your food and is heading to Area 10.</p>
          <div className="progress-list">
            {["Order confirmed", "Food prepared", "Picked up", "Delivered"].map((step, i) => (
              <div className={i < 3 ? "done" : ""} key={step}>
                <span>{i < 3 ? <Check size={14} /> : i + 1}</span>
                <div>
                  <b>{step}</b>
                  <small>
                    {i < 3 ? ["12:05 PM", "12:21 PM", "12:28 PM"][i] : "Expected 12:42 PM"}
                  </small>
                </div>
              </div>
            ))}
          </div>
          <div className="rider-contact">
            <span>CM</span>
            <div>
              <b>Chikondi M.</b>
              <small>
                <Star size={12} fill="currentColor" /> 4.9 · Honda CB125
              </small>
            </div>
            <button aria-label="Message rider" onClick={() => setContact("message")}>
              <MessageCircle size={18} />
            </button>
            <button aria-label="View delivery route" onClick={() => setContact("route")}>
              <Navigation size={18} />
            </button>
          </div>
          <p className="demo-caption">Sample delivery · The map does not show live locations.</p>
          {contact && <DeliveryContact mode={contact} close={() => setContact("")} />}
          <div className="delivery-code">
            <small>Delivery code</small>
            <strong>8 4 1 6</strong>
            <p>Share this code with your rider when your order arrives.</p>
          </div>
          {notice && (
            <div className="toast">
              <Check size={17} /> {notice}
            </div>
          )}
        </aside>
      </main>
    );
  }

  const pageContent = {
    explore: [
      "Discover",
      "Explore Lilongwe",
      "Find your next favourite from restaurants delivering near you.",
    ],
    orders: [
      "Order history",
      "Your orders",
      "Track active deliveries or bring back an old favourite.",
    ],
    offers: [
      "Save more",
      "Offers made for you",
      "Fresh promotions from restaurants you already love.",
    ],
    saved: [
      "Your collection",
      "Saved favourites",
      "Your shortcuts to memorable meals and trusted restaurants.",
    ],
    profile: [
      "Your account",
      "Profile & preferences",
      "Manage delivery details, payments, rewards and support.",
    ],
  }[page]!;

  return (
    <main className="subpage listing-page">
      <PageIntro kicker={pageContent[0]} title={pageContent[1]} copy={pageContent[2]} />
      {page === "explore" && (
        <>
          <div className="explore-tools">
            <label>
              <Search size={19} />
              <input
                value={commerce.search}
                onChange={(event) => commerce.setSearch(event.target.value)}
                autoFocus
                placeholder="Search restaurant or cuisine"
              />
            </label>
            <select
              aria-label="Filter cuisine"
              value={cuisine}
              onChange={(event) => setCuisine(event.target.value)}
            >
              <option value="">All cuisines</option>
              {["Modern African", "Malawian", "Indian", "Mediterranean"].map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
            {["Rating 4.8+", "Under 30 min", "Free delivery"].map((item) => (
              <button
                className={exploreFilter === item ? "active" : ""}
                onClick={() => setExploreFilter(exploreFilter === item ? "" : item)}
                key={item}
              >
                {item}
                <ChevronDown size={14} />
              </button>
            ))}
            <button
              className={discoveryView === "map" ? "active" : ""}
              onClick={() => setDiscoveryView(discoveryView === "map" ? "list" : "map")}
            >
              <MapPin size={15} />
              {discoveryView === "map" ? "List view" : "Map view"}
            </button>
          </div>
          {discoveryView === "map" && (
            <div className="discovery-map">
              <span className="map-city">Lilongwe</span>
              {visibleRestaurants.map((item, i) => (
                <button
                  key={item.name}
                  style={{
                    left: `${12 + (i % 3) * 28}%`,
                    top: `${20 + Math.floor(i / 3) * 36 + (i % 2) * 20}%`,
                  }}
                  onClick={() => {
                    commerce.setRestaurant(item);
                    setPage("restaurant");
                  }}
                >
                  <Store size={17} />
                  <span>
                    {item.name}
                    <small>
                      {item.rating} · {item.time}
                    </small>
                  </span>
                </button>
              ))}
              <p>Illustrative restaurant locations · Not a geographic map</p>
            </div>
          )}
          <div className="restaurant-grid">
            {visibleRestaurants.map((item, i) => (
              <RestaurantCard
                key={`${item.name}${i}`}
                item={item}
                onOpen={() => setPage("restaurant")}
              />
            ))}
          </div>
          {!visibleRestaurants.length && (
            <div className="empty-state">
              <Search size={30} />
              <h2>No restaurants found</h2>
              <p>Try another cuisine or clear your filters.</p>
              <button
                onClick={() => {
                  commerce.setSearch("");
                  setExploreFilter("");
                  setCuisine("");
                }}
              >
                Clear search
              </button>
            </div>
          )}
        </>
      )}
      {page === "orders" && (
        <div className="orders-list">
          <article className="active-order">
            <div className="order-visual">
              <PackageCheck size={28} />
            </div>
            <div>
              <span className="status-pill">On the way</span>
              <h3>{commerce.lastOrder?.restaurant || "Basil & Bloom"}</h3>
              <p>
                {commerce.lastOrder
                  ? commerce.lastOrder.lines
                      .map((line) => `${line.quantity} × ${line.name}`)
                      .join(", ")
                  : "1 × Garden harvest plate (sample order)"}
              </p>
              <b>Arrives by 12:42 PM</b>
            </div>
            <button onClick={() => setPage("tracking")}>
              Track order <ArrowRight size={16} />
            </button>
          </article>
          {["Kaya Kitchen", "Copper Pot", "The Grain Table"].map((name, i) => (
            <article className="past-order" key={name}>
              <span>{name.slice(0, 2).toUpperCase()}</span>
              <div>
                <h3>{name}</h3>
                <p>Delivered · {12 + i} June</p>
                <b>MWK {(14200 + i * 3100).toLocaleString()}</b>
              </div>
              <div className="history-actions">
                <button onClick={() => setHistoryRestaurant(name)}>Details & review</button>
                <button onClick={() => commerce.setDish(meals[i % meals.length])}>Reorder</button>
              </div>
            </article>
          ))}
        </div>
      )}
      {page === "offers" && (
        <div className="offer-grid">
          {[
            ["20% off lunch", "SWIVTLUNCH", "#f06a14"],
            ["Free delivery weekend", "FREEWEEKEND", "#1e5c4b"],
            ["MWK 5,000 off", "WELCOME5", "#272422"],
          ].map(([title, code, color]) => (
            <article style={{ background: color }} key={title}>
              <span>Limited offer</span>
              <h2>{title}</h2>
              <p>
                Use code <b>{code}</b> at checkout.
              </p>
              <button onClick={() => setPage("explore")}>
                Order now <ArrowRight size={16} />
              </button>
            </article>
          ))}
        </div>
      )}
      {page === "saved" && (
        <div className="restaurant-grid">
          {restaurants
            .filter((item) => commerce.saved.includes(item.name))
            .map((item) => (
              <RestaurantCard key={item.name} item={item} onOpen={() => setPage("restaurant")} />
            ))}
        </div>
      )}
      {page === "saved" && !commerce.saved.length && (
        <div className="empty-state">
          <Heart size={36} />
          <h2>Keep your favourites close</h2>
          <p>Tap the heart on a restaurant to save it here.</p>
          <button onClick={() => setPage("explore")}>Discover restaurants</button>
        </div>
      )}
      {page === "profile" && (
        <div className="settings-grid">
          {[
            [MapPin, "Addresses", "2 saved places"],
            [CreditCard, "Payment methods", "Airtel Money · Visa"],
            [Star, "SWIVT rewards", "2,840 points"],
            [Bell, "Notifications", "Order and offer preferences"],
            [MessageCircle, "Help & support", "We usually reply in 2 min"],
            [Settings, "Account settings", "Security, privacy and language"],
            [UsersRound, "Refer a friend", "Share something delicious"],
          ].map(([Icon, title, text]) => (
            <button key={title as string} onClick={() => setAccountSection(title as string)}>
              <Icon size={21} />
              <span>
                <b>{title as string}</b>
                <small>{text as string}</small>
              </span>
              <ChevronRight size={17} />
            </button>
          ))}
        </div>
      )}
      {page === "profile" && (
        <button className="onboarding-launch" onClick={() => setOnboarding(true)}>
          <Zap size={20} />
          <span>
            <b>New to SWIVT?</b>
            <small>Explore the welcome, sign-in and setup screens</small>
          </span>
          <ArrowRight size={19} />
        </button>
      )}
      {onboarding && <OnboardingPreview close={() => setOnboarding(false)} />}
      {historyRestaurant && (
        <OrderDetails restaurant={historyRestaurant} close={() => setHistoryRestaurant("")} />
      )}
      {notice && (
        <div className="toast">
          <Check size={17} /> {notice}
        </div>
      )}
    </main>
  );
}

function CheckoutBlock({
  icon: Icon,
  title,
  text,
  action,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
  action: string;
}) {
  const [open, setOpen] = useState(false);
  const commerce = useCommerce();
  const [selection, setSelection] = useState(
    title === "Delivery address" ? commerce.location : text,
  );
  const options =
    title === "Delivery address"
      ? commerce.addresses.map((item) => item.address)
      : title === "Payment"
        ? ["Airtel Money · •••• 2841", "TNM Mpamba", "Cash on delivery"]
        : [
            "As soon as possible · 20–30 min",
            "Today · 1:00–1:30 PM",
            "Today · 6:00–6:30 PM",
            "Tomorrow · 12:00–12:30 PM",
          ];
  return (
    <div className="checkout-block">
      <span>
        <Icon size={20} />
      </span>
      <div>
        <h3>{title}</h3>
        <p>{selection}</p>
      </div>
      <button onClick={() => setOpen(true)}>{action}</button>
      {open && (
        <Dialog title={title} close={() => setOpen(false)}>
          <div className="selection-options">
            {options.map((option) => (
              <button
                className={selection === option ? "chosen" : ""}
                key={option}
                onClick={() => {
                  setSelection(option);
                  if (title === "Delivery address") commerce.setLocation(option);
                  setOpen(false);
                }}
              >
                <span>{option}</span>
                {selection === option ? <Check size={17} /> : <ChevronRight size={17} />}
              </button>
            ))}
          </div>
        </Dialog>
      )}
    </div>
  );
}

function OrderSummary({
  cart,
  action,
  onAction,
}: {
  cart: number;
  action: string;
  onAction: () => void;
}) {
  const commerce = useCommerce();
  const { subtotal, discount, deliveryFee } = commerce;
  return (
    <aside className="order-summary">
      <h2>Order summary</h2>
      <div>
        <span>Subtotal</span>
        <b>MWK {subtotal.toLocaleString()}</b>
      </div>
      <div>
        <span>Delivery fee</span>
        <b>MWK {deliveryFee.toLocaleString()}</b>
      </div>
      {discount > 0 && (
        <div className="discount-row">
          <span>{commerce.discountCode}</span>
          <b>− MWK {discount.toLocaleString()}</b>
        </div>
      )}
      <div>
        <span>Service fee</span>
        <b>MWK 500</b>
      </div>
      <div className="summary-total">
        <span>Total</span>
        <strong>MWK {commerce.total.toLocaleString()}</strong>
      </div>
      <button onClick={onAction}>
        {action}
        <ArrowRight size={17} />
      </button>
      <small>Demo checkout · No payment is processed</small>
    </aside>
  );
}

const dashboardData: Record<
  Exclude<Workspace, "customer" | "rider" | "catering">,
  { metrics: [string, string, string][]; title: string; action: string }
> = {
  restaurant: {
    metrics: [
      ["MWK 842k", "Revenue today", "+12.4% vs last Tuesday"],
      ["48", "Orders today", "+8.2% vs last Tuesday"],
      ["22 min", "Avg. prep time", "-3 min vs last week"],
      ["4.8", "Customer rating", "+0.2 vs last month"],
    ],
    title: "Order activity",
    action: "Manage orders",
  },
  admin: {
    metrics: [
      ["2,841", "Orders today", "+18.3% vs last Tuesday"],
      ["MWK 48.2m", "Platform volume", "+11.2% vs last week"],
      ["264", "Riders online", "+6.8% vs last Tuesday"],
      ["96.8%", "On-time delivery", "+1.4 pts vs last week"],
    ],
    title: "Marketplace activity",
    action: "Open live ops",
  },
  institution: {
    metrics: [
      ["84", "Meals this week", "+12 vs last week"],
      ["MWK 1.28m", "June spend", "68% budget"],
      ["4", "Active schedules", "On track"],
      ["126", "Team members", "+8"],
    ],
    title: "Upcoming meal schedule",
    action: "Create group order",
  },
};

const activity: Record<string, { labels: string[]; values: number[]; current: number; note: string }> = {
  Today: {
    labels: ["8", "9", "10", "11", "12", "13", "14", "15"],
    values: [2, 3, 5, 9, 12, 7, 4, 6],
    current: 7,
    note: "Orders per hour, 8 AM to now",
  },
  "This week": {
    labels: ["Wed", "Thu", "Fri", "Sat", "Sun", "Mon", "Tue"],
    values: [52, 47, 58, 71, 83, 64, 48],
    current: 6,
    note: "Orders per day, last 7 days",
  },
  "This month": {
    labels: ["1–7 Jun", "8–14 Jun", "15–18 Jun"],
    values: [338, 362, 191],
    current: 2,
    note: "Orders per week, June so far",
  },
};
const activityScale = { restaurant: 1, admin: 58, institution: 0.4 } as const;

function ActivityChart({
  type,
  period,
}: {
  type: "restaurant" | "admin" | "institution";
  period: string;
}) {
  const data = activity[period];
  const values = data.values.map((v) => Math.max(1, Math.round(v * activityScale[type])));
  const max = Math.max(...values);
  const step = Math.pow(10, Math.floor(Math.log10(max)));
  const top = Math.ceil(max / step / 2) * step * 2 || 10;
  const ticks = [top, top / 2, 0];
  return (
    <div className="grid grid-cols-[auto_1fr] gap-x-3">
      <div className="flex h-56 flex-col justify-between pb-0 text-right font-mono text-xs text-muted-foreground tabular-nums">
        {ticks.map((t) => (
          <span key={t} className="-translate-y-1/2 first:translate-y-0 last:translate-y-0">
            {t.toLocaleString()}
          </span>
        ))}
      </div>
      <div className="relative h-56 border-b border-border">
        <div className="absolute inset-x-0 top-0 border-t border-dashed border-border" />
        <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-border" />
        <div className="relative flex h-full items-end gap-[6%] px-[3%]">
          {values.map((v, i) => (
            <div key={i} className="group relative flex h-full flex-1 items-end">
              <span
                className={cn(
                  "block w-full rounded-t-[3px] transition-colors duration-150",
                  i === data.current ? "bg-brand" : "bg-[#d9d5ce] group-hover:bg-[#c4bfb6]",
                )}
                style={{ height: `${(v / top) * 100}%` }}
              />
              <span className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 font-mono text-xs text-foreground tabular-nums opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                {v.toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>
      <span />
      <div className="flex gap-[6%] px-[3%] pt-2">
        {data.labels.map((label, i) => (
          <span
            key={label}
            className={cn(
              "flex-1 text-center font-mono text-xs",
              i === data.current ? "text-foreground" : "text-muted-foreground",
            )}
          >
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

function Dashboard({
  type,
  setWorkspace,
}: {
  type: "restaurant" | "admin" | "institution";
  setWorkspace: (v: Workspace) => void;
}) {
  const data = dashboardData[type];
  const route = useDemoRoute();
  const knownModules = [
    "Overview",
    "Orders",
    "Live orders",
    "Menu",
    "Customers",
    "Restaurants",
    "Riders",
    "Settings",
    "Analytics",
    "Meal plans",
    ...operationsPages,
  ];
  const active = knownModules.includes(route.section) ? route.section : "Overview";
  const setActive = (section: string) => route.navigate(type, "home", section);
  const [period, setPeriod] = useState("This week");
  const defaultAction =
    type === "restaurant" ? "Orders" : type === "admin" ? "Live orders" : "Group orders";
  const live: [string, string, string][] =
    type === "institution"
      ? [
          ["12:30", "Team lunch · 42 meals", "Confirmed"],
          ["13:15", "Client meeting · 12 meals", "Awaiting approval"],
          ["18:00", "Friday social · 68 meals", "Confirmed"],
        ]
      : [
          ["12:30", "SW-2841", "Out for delivery"],
          ["13:15", "SW-2840", "Preparing"],
          ["13:20", "SW-2839", "Ready for pickup"],
        ];
  return (
    <SidebarProvider className="min-h-svh">
      <DashboardSide type={type} active={active} setActive={setActive} setWorkspace={setWorkspace} />
      <SidebarInset className="bg-background">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/95 px-4 backdrop-blur-sm md:hidden">
          <SidebarTrigger />
          <Mark />
        </header>
        <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-6 py-8 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div className="flex flex-col gap-1.5">
              <p className="text-sm text-muted-foreground">{workspaceCopy[type].eyebrow}</p>
              <h1 className="text-[28px] leading-tight font-medium">
                {active === "Overview" ? workspaceCopy[type].title : active}
              </h1>
              <p className="text-sm text-muted-foreground">
                {active === "Overview"
                  ? workspaceCopy[type].subtitle
                  : `Manage ${active.toLowerCase()} across your ${type === "admin" ? "platform" : type} workspace`}
              </p>
            </div>
            <Button className="h-10 gap-1.5 px-4" onClick={() => setActive(defaultAction)}>
              <Plus className="size-4" strokeWidth={1.5} />
              {data.action}
            </Button>
          </div>
          {active !== "Overview" ? (
            operationsPages.includes(active) || (active === "Settings" && type === "admin") ? (
              <Suspense
                fallback={
                  <div className="page-loading">
                    <span />
                    <p>Opening {active.toLowerCase()}</p>
                  </div>
                }
              >
                <OperationsPage key={`${type}-${active}`} mode={type} page={active} />
              </Suspense>
            ) : ["Settings", "Analytics", "Meal plans"].includes(active) ? (
              <WorkspaceSecondary key={`${type}-${active}`} type={type} page={active} />
            ) : (
              <DashboardModule key={`${type}-${active}`} type={type} active={active} />
            )
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {data.metrics.map(([value, label, trend]) => {
                  const down = trend.startsWith("-");
                  const good = type === "restaurant" && label.startsWith("Avg.") ? down : !down;
                  return (
                    <Card key={label} className="gap-0 rounded-xl py-5 shadow-none ring-1 ring-border">
                      <CardContent className="flex flex-col gap-2 px-5">
                        <span className="text-[13px] text-muted-foreground">{label}</span>
                        <span className="text-[28px] leading-none font-medium tabular-nums">{value}</span>
                        <span
                          className={cn(
                            "text-xs tabular-nums",
                            /^[+-]/.test(trend) ? (good ? "text-[#15803d]" : "text-destructive") : "text-muted-foreground",
                          )}
                        >
                          {trend}
                        </span>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
              <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                <Card className="gap-6 rounded-xl py-6 shadow-none ring-1 ring-border">
                  <CardHeader className="flex flex-row items-start justify-between gap-4 px-6">
                    <div className="flex flex-col gap-1">
                      <CardTitle className="text-base font-medium">{data.title}</CardTitle>
                      <CardDescription>
                        {type === "institution"
                          ? activity[period].note.replace("Orders", "Meals")
                          : activity[period].note}
                      </CardDescription>
                    </div>
                    <Tabs value={period} onValueChange={(v) => setPeriod(v as string)}>
                      <TabsList>
                        {["Today", "This week", "This month"].map((p) => (
                          <TabsTrigger key={p} value={p} className="px-2.5 text-xs">
                            {p === "This week" ? "7 days" : p === "This month" ? "Month" : p}
                          </TabsTrigger>
                        ))}
                      </TabsList>
                    </Tabs>
                  </CardHeader>
                  <CardContent className="px-6">
                    <ActivityChart type={type} period={period} />
                  </CardContent>
                </Card>
                <Card className="gap-4 rounded-xl py-6 shadow-none ring-1 ring-border">
                  <CardHeader className="flex flex-row items-start justify-between px-6">
                    <div className="flex flex-col gap-1">
                      <CardTitle className="text-base font-medium">
                        {type === "institution" ? "Today’s deliveries" : "In the kitchen now"}
                      </CardTitle>
                      <CardDescription>
                        {type === "restaurant"
                          ? "8 orders in progress"
                          : type === "admin"
                            ? "2,841 orders across Malawi today"
                            : "3 scheduled · 122 meals"}
                      </CardDescription>
                    </div>
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <span className="size-1.5 rounded-full bg-[#16a34a]" />
                      Live
                    </span>
                  </CardHeader>
                  <CardContent className="flex flex-col px-3">
                    {live.map(([time, ref, status]) => (
                      <button
                        key={ref}
                        onClick={() => setActive(defaultAction)}
                        className="grid h-14 grid-cols-[1fr_auto] items-center gap-3 rounded-lg px-3 text-left transition-colors duration-150 hover:bg-muted"
                      >
                        <span className="flex flex-col gap-0.5">
                          {type === "institution" ? (
                            <span className="text-sm">{ref}</span>
                          ) : (
                            <Ticket className="w-fit">{ref}</Ticket>
                          )}
                          <span className="text-xs text-muted-foreground">{status}</span>
                        </span>
                        <span className="font-mono text-xs text-muted-foreground tabular-nums">{time}</span>
                      </button>
                    ))}
                    <Button
                      variant="ghost"
                      className="mt-2 justify-start gap-1.5 px-3 text-muted-foreground"
                      onClick={() => setActive(defaultAction)}
                    >
                      View all {type === "institution" ? "deliveries" : "orders"}
                      <ArrowRight className="size-4" strokeWidth={1.5} />
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </>
          )}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

function DashboardModule({
  type,
  active,
}: {
  type: "restaurant" | "admin" | "institution";
  active: string;
}) {
  const [filter, setFilter] = useState("All");
  const [created, setCreated] = useState(false);
  const [selectedRow, setSelectedRow] = useState("");
  const [pageNumber, setPageNumber] = useState(1);
  const [query, setQuery] = useState("");
  const [extraRows, setExtraRows] = useState<string[][]>([]);
  const [edits, setEdits] = useState<Record<string, string[]>>({});
  const [recordName, setRecordName] = useState("");
  const [recordDetail, setRecordDetail] = useState("");
  const [recordValue, setRecordValue] = useState("");
  const [recordStatus, setRecordStatus] = useState("Active");
  const rows =
    active.includes("Order") || active === "Live orders"
      ? [
          ["#SW-2841", "Tadala Banda", "MWK 18,400", "Preparing"],
          ["#SW-2840", "James Phiri", "MWK 32,800", "Ready"],
          ["#SW-2839", "Mwayi Group", "MWK 146,000", "Confirmed"],
          ["#SW-2838", "Linda Zulu", "MWK 12,500", "Delivered"],
        ]
      : active === "Menu"
        ? [
            ["Harvest bowl", "Bowls", "MWK 9,800", "Available"],
            ["Flame-grilled chicken", "Grills", "MWK 12,500", "Available"],
            ["Mushroom flatbread", "Mains", "MWK 11,200", "Low stock"],
            ["Fresh ginger juice", "Drinks", "MWK 3,500", "Available"],
          ]
        : active === "Customers" || active === "Members" || active === "Team"
          ? [
              ["Tadala Banda", "Customer", "12 orders", "Active"],
              ["James Phiri", "Manager", "Area 10", "Active"],
              ["Linda Zulu", "Finance", "Lilongwe", "Invited"],
              ["Mwayi Gondwe", "Member", "8 orders", "Active"],
            ]
          : active === "Restaurants"
            ? restaurants.map((r) => [r.name, r.cuisine.split(" · ")[0], r.rating, "Active"])
            : active === "Riders"
              ? [
                  ["Chikondi M.", "4.9 rating", "18 deliveries", "Online"],
                  ["Peter K.", "4.8 rating", "14 deliveries", "On delivery"],
                  ["Lusekero J.", "4.7 rating", "9 deliveries", "Offline"],
                  ["Tapiwa N.", "4.9 rating", "21 deliveries", "Online"],
                ]
              : [
                  ["June statement", "18 June 2025", "MWK 842,000", "Completed"],
                  ["Weekly payout", "16 June 2025", "MWK 3,240,000", "Processing"],
                  ["Platform commission", "15 June 2025", "MWK 428,000", "Completed"],
                  ["May report", "31 May 2025", "MWK 12,840,000", "Completed"],
                ];
  const allRows = [...rows, ...extraRows].map((row) => edits[row[0]] || row);
  const filteredRows = allRows.filter(
    (row) =>
      row.join(" ").toLowerCase().includes(query.toLowerCase()) &&
      (filter === "All" ||
        (filter === "Pending"
          ? ["Preparing", "Confirmed", "Invited", "Processing", "Low stock"].includes(row[3])
          : !["Delivered", "Completed", "Offline", "Invited"].includes(row[3]))),
  );
  const visibleRows = filteredRows.slice((pageNumber - 1) * 4, pageNumber * 4);
  const openRecord = (row?: string[]) => {
    setRecordName(row?.[0] || "");
    setRecordDetail(row?.[1] || "");
    setRecordValue(row?.[2] || "");
    setRecordStatus(row?.[3] || "Active");
    if (row) setSelectedRow(row[0]);
    else setCreated(true);
  };
  return (
    <section className="module-card">
      <div className="module-toolbar">
        <label>
          <Search size={17} />
          <input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPageNumber(1);
            }}
            placeholder={`Search ${active.toLowerCase()}`}
          />
        </label>
        <div>
          {["All", "Active", "Pending"].map((item) => (
            <button
              className={filter === item ? "active" : ""}
              onClick={() => {
                setFilter(item);
                setPageNumber(1);
              }}
              key={item}
            >
              {item}
            </button>
          ))}
        </div>
        <button className="module-add" onClick={() => openRecord()}>
          <Plus size={16} /> Add new
        </button>
      </div>
      {(created || selectedRow) && (
        <Dialog
          title={created ? `New ${active.toLowerCase()} record` : `Details · ${selectedRow}`}
          close={() => {
            setCreated(false);
            setSelectedRow("");
          }}
        >
          <form
            className="product-form"
            onSubmit={(event) => {
              event.preventDefault();
              const row = [recordName, recordDetail, recordValue, recordStatus];
              if (created) setExtraRows([...extraRows, row]);
              else setEdits({ ...edits, [selectedRow]: row });
              setCreated(false);
              setSelectedRow("");
            }}
          >
            <p>Edit this record in the demo workspace. Changes are not sent to a server.</p>
            <label>
              Name or reference
              <input
                required
                value={recordName}
                onChange={(event) => setRecordName(event.target.value)}
              />
            </label>
            <label>
              {active === "Menu" ? "Category" : "Details"}
              <input
                required
                value={recordDetail}
                onChange={(event) => setRecordDetail(event.target.value)}
              />
            </label>
            <label>
              {active === "Menu" ? "Price (MWK)" : "Value or summary"}
              <input
                required
                value={recordValue}
                onChange={(event) => setRecordValue(event.target.value)}
              />
            </label>
            <label>
              Status
              <select
                value={recordStatus}
                onChange={(event) => setRecordStatus(event.target.value)}
              >
                {Array.from(
                  new Set([
                    recordStatus,
                    "Active",
                    "Pending",
                    "Preparing",
                    "Ready",
                    "Delivered",
                    "Available",
                    "Unavailable",
                    "Completed",
                    "Suspended",
                  ]),
                ).map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
            </label>
            <button className="form-submit">
              Save demo record
              <Check size={17} />
            </button>
          </form>
        </Dialog>
      )}
      <div className="data-table">
        <div className="table-head">
          <span>Name / ID</span>
          <span>Details</span>
          <span>Value</span>
          <span>Status</span>
          <span />
        </div>
        {visibleRows.map((row) => (
          <button className="table-row" key={row[0]} onClick={() => openRecord(row)}>
            <b>{row[0]}</b>
            <span>{row[1]}</span>
            <strong>{row[2]}</strong>
            <i className={row[3].toLowerCase().replace(" ", "-")}>{row[3]}</i>
            <ChevronRight size={17} />
          </button>
        ))}
        {!visibleRows.length && (
          <div className="module-empty">
            <Search size={25} />
            <p>No records match these filters.</p>
            <button
              onClick={() => {
                setQuery("");
                setFilter("All");
                setPageNumber(1);
              }}
            >
              Clear filters
            </button>
          </div>
        )}
      </div>
      <div className="module-footer">
        <span>
          Page {pageNumber} · {filteredRows.length} results
        </span>
        <div>
          <button
            disabled={pageNumber === 1}
            onClick={() => setPageNumber(Math.max(1, pageNumber - 1))}
          >
            Previous
          </button>
          <button
            disabled={pageNumber * 4 >= filteredRows.length}
            onClick={() => setPageNumber(pageNumber + 1)}
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}

function DashboardSide({
  type,
  active,
  setActive,
  setWorkspace,
}: {
  type: "restaurant" | "admin" | "institution";
  active: string;
  setActive: (v: string) => void;
  setWorkspace: (v: Workspace) => void;
}) {
  const groups: [string, [LucideIcon, string][]][] =
    type === "restaurant"
      ? [
          ["Kitchen", [[LayoutDashboard, "Overview"], [ShoppingBag, "Orders"], [UtensilsCrossed, "Menu"], [Star, "Reviews"]]],
          ["Business", [[BarChart3, "Analytics"], [WalletCards, "Payouts"], [Zap, "Promotions"], [PackageCheck, "Reports"]]],
          ["Team", [[UsersRound, "Team"], [Store, "Branches"]]],
        ]
      : type === "admin"
        ? [
            ["Marketplace", [[LayoutDashboard, "Overview"], [ShoppingBag, "Live orders"], [UsersRound, "Customers"], [Store, "Restaurants"], [Bike, "Riders"]]],
            ["Money", [[CircleDollarSign, "Finance"], [CreditCard, "Refunds"]]],
            ["Trust", [[PackageCheck, "Verification"], [MessageCircle, "Complaints"], [ShieldCheck, "Permissions"], [Clock3, "Audit logs"]]],
            ["Network", [[MapPin, "Delivery zones"], [UsersRound, "Institutions"], [UtensilsCrossed, "Catering partners"], [Store, "Suppliers"], [Zap, "Integrations"], [BarChart3, "Reports"]]],
          ]
        : [
            ["Meals", [[LayoutDashboard, "Overview"], [CalendarDays, "Meal plans"], [ShoppingBag, "Orders"], [UsersRound, "Group orders"]]],
            ["Company", [[UsersRound, "Members"], [CreditCard, "Billing"], [MapPin, "Locations"], [BarChart3, "Reports"]]],
          ];
  const place = type === "restaurant" ? "Area 10 branch" : type === "admin" ? "Operations HQ" : "Corporate plan";
  return (
    <Sidebar collapsible="offcanvas" className="border-r border-sidebar-border">
      <SidebarHeader className="gap-3 px-3 pt-4">
        <div className="flex h-8 items-center px-2">
          <Mark />
        </div>
        <WorkspaceSwitcher
          workspace={type}
          setWorkspace={setWorkspace}
          align="start"
          className="w-full bg-sidebar"
        />
        <p className="px-2 text-xs text-muted-foreground">{place}</p>
      </SidebarHeader>
      <SidebarContent className="px-1">
        {groups.map(([label, links]) => (
          <SidebarGroup key={label} className="py-1">
            <SidebarGroupLabel className="text-xs font-normal text-muted-foreground">{label}</SidebarGroupLabel>
            <SidebarMenu className="gap-0.5">
              {links.map(([Icon, item]) => (
                <SidebarMenuItem key={item}>
                  <SidebarMenuButton
                    isActive={active === item}
                    onClick={() => setActive(item)}
                    className="h-8 gap-2.5 text-[13px] data-active:bg-sidebar-accent data-active:font-medium"
                  >
                    <Icon className="size-4 text-muted-foreground" strokeWidth={1.5} />
                    <span>{item}</span>
                  </SidebarMenuButton>
                  {item === "Live orders" && (
                    <SidebarMenuBadge className="font-mono text-xs font-normal text-muted-foreground">24</SidebarMenuBadge>
                  )}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter className="gap-1 border-t border-sidebar-border px-3 py-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              isActive={active === "Settings"}
              onClick={() => setActive("Settings")}
              className="h-8 gap-2.5 text-[13px]"
            >
              <Settings className="size-4 text-muted-foreground" strokeWidth={1.5} />
              <span>Settings</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <div className="flex items-center gap-2.5 px-2 pt-2">
          <Avatar className="size-8">
            <AvatarFallback className="bg-secondary text-xs font-medium text-foreground">TM</AvatarFallback>
          </Avatar>
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate text-[13px] font-medium">Thandi Moyo</span>
            <span className="truncate text-xs text-muted-foreground">Workspace admin</span>
          </span>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

function RiderView() {
  const [online, setOnline] = useState(true);
  const [requestState, setRequestState] = useState<"new" | "accepted" | "declined" | "route">(
    "new",
  );
  const [riderPage, setRiderPage] = useState("Deliveries");
  const [riderAlerts, setRiderAlerts] = useState(false);
  const [setup, setSetup] = useState(false);
  return (
    <main className="rider-page">
      <div className="rider-phone">
        <div className="mobile-head">
          <Mark />
          <button
            className="icon-button"
            aria-label="Rider notifications"
            onClick={() => setRiderAlerts(true)}
          >
            <Bell size={20} />
            <i />
          </button>
        </div>
        <div className="rider-page-tabs">
          {["Deliveries", "Earnings", "Performance", "Safety"].map((item) => (
            <button
              className={riderPage === item ? "active" : ""}
              key={item}
              onClick={() => setRiderPage(item)}
            >
              {item}
            </button>
          ))}
          <button onClick={() => setSetup(true)}>Join SWIVT</button>
        </div>
        {riderPage !== "Deliveries" ? (
          <RiderSecondary page={riderPage} />
        ) : requestState === "route" ? (
          <RiderDelivery finish={() => setRequestState("new")} />
        ) : (
          <>
            <div className="rider-greeting">
              <div>
                <span>{workspaceCopy.rider.eyebrow}</span>
                <h1>Chikondi M.</h1>
              </div>
              <button
                onClick={() => setOnline(!online)}
                className={online ? "toggle on" : "toggle"}
              >
                <span /> {online ? "Online" : "Offline"}
              </button>
            </div>
            <div className="rider-map">
              <div className="map-road r1" />
              <div className="map-road r2" />
              <div className="map-road r3" />
              <span className="zone z1">Area 10</span>
              <span className="zone z2">City Centre</span>
              <div className="rider-pin">
                <Navigation size={18} fill="currentColor" />
              </div>
              <div className="hotspot">
                <Zap size={15} fill="currentColor" /> High demand
              </div>
            </div>
            <section className="rider-sheet">
              <div className="sheet-handle" />
              <div className="earnings-head">
                <div>
                  <small>Today’s earnings</small>
                  <strong>MWK 28,400</strong>
                </div>
                <span>
                  +18% <TrendingUp size={15} />
                </span>
              </div>
              <div className="rider-stats">
                <div>
                  <b>7</b>
                  <small>Deliveries</small>
                </div>
                <div>
                  <b>4h 12m</b>
                  <small>Online</small>
                </div>
                <div>
                  <b>4.9</b>
                  <small>Rating</small>
                </div>
              </div>
              <div className="request">
                {!online && requestState === "new" ? (
                  <div className="accepted-delivery">
                    <span>
                      <Clock3 size={22} />
                    </span>
                    <h3>You’re offline</h3>
                    <p>Go online when you’re ready to receive delivery requests.</p>
                    <button onClick={() => setOnline(true)}>Go online</button>
                  </div>
                ) : requestState === "accepted" ? (
                  <div className="accepted-delivery">
                    <span>
                      <Check size={22} />
                    </span>
                    <h3>Delivery accepted</h3>
                    <p>Head to Kaya Kitchen in Area 3. The order will be ready in 8 minutes.</p>
                    <button onClick={() => setRequestState("route")}>
                      <Navigation size={17} /> Start navigation
                    </button>
                  </div>
                ) : requestState === "declined" ? (
                  <div className="accepted-delivery">
                    <span>
                      <Clock3 size={22} />
                    </span>
                    <h3>Finding another request</h3>
                    <p>Stay online and we’ll send the next suitable delivery your way.</p>
                    <button onClick={() => setRequestState("new")}>Show next request</button>
                  </div>
                ) : (
                  <>
                    <div className="request-top">
                      <span>
                        <Zap size={15} fill="currentColor" /> New request
                      </span>
                      <b>00:24</b>
                    </div>
                    <h3>Kaya Kitchen</h3>
                    <div className="route-row">
                      <span className="route-dots">
                        <i />
                        <i />
                      </span>
                      <div>
                        <p>Area 3, Chilambula Road</p>
                        <p>Area 10, Mwayi Avenue</p>
                      </div>
                    </div>
                    <div className="request-meta">
                      <span>
                        <Navigation size={15} /> 4.8 km
                      </span>
                      <span>
                        <Clock3 size={15} /> 22 min
                      </span>
                      <b>MWK 4,200</b>
                    </div>
                    <div className="request-actions">
                      <button onClick={() => setRequestState("declined")}>
                        <X size={18} /> Decline
                      </button>
                      <button onClick={() => setRequestState("accepted")}>
                        <Check size={18} /> Accept delivery
                      </button>
                    </div>
                  </>
                )}
              </div>
            </section>
          </>
        )}
      </div>
      {setup && <PartnerSetup close={() => setSetup(false)} />}
      {riderAlerts && (
        <Dialog title="Rider updates" close={() => setRiderAlerts(false)}>
          <div className="product-form">
            <h3>Lunch demand is picking up</h3>
            <p>City Centre and Area 10 are popular pickup areas in this demo.</p>
            <h3>Weekly target reminder</h3>
            <p>You’re 8 deliveries away from your weekly goal.</p>
            <button
              className="form-submit"
              onClick={() => {
                setRiderAlerts(false);
                setRiderPage("Performance");
              }}
            >
              View performance
              <ArrowRight size={16} />
            </button>
          </div>
        </Dialog>
      )}
    </main>
  );
}

function CateringView() {
  const [searched, setSearched] = useState(false);
  const [occasion, setOccasion] = useState("");
  const [quoteCaterer, setQuoteCaterer] = useState("");
  const [view, setView] = useState("Discover caterers");
  const [eventDate, setEventDate] = useState("");
  const [eventGuests, setEventGuests] = useState("80");
  return (
    <main className="catering-page">
      <nav className="catering-tabs">
        {["Discover caterers", "Compare packages", "My bookings"].map((tab) => (
          <button className={view === tab ? "active" : ""} key={tab} onClick={() => setView(tab)}>
            {tab}
          </button>
        ))}
      </nav>
      {view === "Compare packages" ? (
        <CateringPackages requestQuote={setQuoteCaterer} />
      ) : view === "My bookings" ? (
        <BookingCentre />
      ) : (
        <>
          <section className="catering-hero">
            <div>
              <span className="section-kicker">SWIVT Gather</span>
              <h1>Caterers for your next gathering, from 10 guests to 1,000</h1>
              <p>
                Compare menus from verified Lilongwe caterers, request a quote and confirm the
                booking in one place.
              </p>
              <form
                className="event-search"
                onSubmit={(event) => {
                  event.preventDefault();
                  setSearched(true);
                }}
              >
                <label>
                  <CalendarDays size={19} />
                  <span>
                    <small>Event date</small>
                    <input
                      aria-label="Event date"
                      type="date"
                      required
                      value={eventDate}
                      onChange={(event) => setEventDate(event.target.value)}
                      min={new Date().toISOString().slice(0, 10)}
                    />
                  </span>
                </label>
                <label>
                  <UsersRound size={19} />
                  <span>
                    <small>Guests</small>
                    <input
                      aria-label="Guest count"
                      type="number"
                      min="10"
                      max="1000"
                      required
                      value={eventGuests}
                      onChange={(event) => setEventGuests(event.target.value)}
                    />
                  </span>
                </label>
                <button type="submit">
                  Find caterers <ArrowRight size={18} />
                </button>
              </form>
            </div>
            <div className="catering-image">
              <img src="/assets/swivt-feast.png" alt="Catering spread" />
              <div>
                <Star size={16} fill="currentColor" />
                <b>4.9 average</b>
                <span>from verified hosts</span>
              </div>
            </div>
          </section>
          <section className="content-shell catering-content">
            <div className="section-heading">
              <div>
                <span className="section-kicker">Handpicked</span>
                <h2>Designed for your occasion</h2>
              </div>
            </div>
            <div className="occasion-grid">
              {[
                ["Corporate events", "Polished menus, delivered on time"],
                ["Celebrations", "Generous spreads made to share"],
                ["Intimate gatherings", "Beautiful food for smaller tables"],
              ].map((x, i) => (
                <article key={x[0]} className={`occasion o${i}`}>
                  <span className="font-mono">0{i + 1}</span>
                  <div>
                    <h3>{x[0]}</h3>
                    <p>{x[1]}</p>
                    <button onClick={() => setOccasion(x[0])}>
                      Explore <ArrowRight size={16} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
            {(searched || occasion) && (
              <div className="caterer-results">
                <div>
                  <span className="section-kicker">SAMPLE CATERERS · {eventGuests} GUESTS</span>
                  <h2>{occasion || "Recommended caterers"}</h2>
                </div>
                {restaurants.slice(0, 3).map((item) => (
                  <article key={item.name}>
                    <img src={item.image} alt="" />
                    <div>
                      <small>Verified caterer</small>
                      <h3>{item.name} Events</h3>
                      <p>From MWK 18,500 per guest · 30–250 guests</p>
                      <span>
                        <Star size={13} fill="currentColor" /> {item.rating}
                      </span>
                    </div>
                    <button onClick={() => setQuoteCaterer(item.name)}>Request quote</button>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
      {quoteCaterer && (
        <QuoteDialog
          caterer={quoteCaterer}
          initialDate={eventDate}
          initialGuests={eventGuests}
          close={() => setQuoteCaterer("")}
        />
      )}
    </main>
  );
}

function BottomNav({ page, setPage }: { page: CustomerPage; setPage: (v: CustomerPage) => void }) {
  const items: [LucideIcon, string, CustomerPage][] = [
    [Home, "Home", "home"],
    [Compass, "Explore", "explore"],
    [ShoppingBag, "Orders", "orders"],
    [Heart, "Saved", "saved"],
    [UserRound, "Profile", "profile"],
  ];
  return (
    <nav className="bottom-nav">
      {items.map(([Icon, label, target]) => (
        <button
          key={label}
          className={
            page === target || (target === "orders" && page === "tracking") ? "active" : ""
          }
          onClick={() => setPage(target)}
        >
          <Icon size={20} />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}

function SwivtApp() {
  const route = useDemoRoute();
  const workspace = route.workspace as Workspace;
  const commerce = useCommerce();
  const cart = commerce.lines.reduce((sum, line) => sum + line.quantity, 0);
  const page = route.page as CustomerPage;
  const setPage = (next: CustomerPage) => route.navigate("customer", next);
  const [panel, setPanel] = useState<"notifications" | "profile" | null>(null);
  const isDash = workspace === "restaurant" || workspace === "admin" || workspace === "institution";
  const changeWorkspace = (next: Workspace) => {
    route.navigate(next);
  };
  const addToCart = (dish: Dish) => commerce.setDish(dish);
  return (
    <div className="app">
      {!isDash && (
        <Header
          workspace={workspace}
          setWorkspace={changeWorkspace}
          cart={cart}
          page={page}
          setPage={setPage}
          openPanel={setPanel}
        />
      )}
      {workspace === "customer" && page === "home" && (
        <CustomerHome addToCart={addToCart} setPage={setPage} />
      )}
      {workspace === "customer" && page !== "home" && (
        <CustomerSubPage page={page} setPage={setPage} cart={cart} />
      )}
      {isDash && <Dashboard key={workspace} type={workspace} setWorkspace={changeWorkspace} />}
      {workspace === "rider" && <RiderView />}
      {workspace === "catering" && <CateringView />}
      {workspace === "customer" && <BottomNav page={page} setPage={setPage} />}
      <UtilitySheet
        type={panel}
        close={() => setPanel(null)}
        goProfile={(section = "") => {
          setPanel(null);
          route.navigate("customer", "profile", section);
        }}
        goPage={(next) => {
          setPanel(null);
          setPage(next);
        }}
      />
      {commerce.dish && <ProductDetails key={`${commerce.dish.place}-${commerce.dish.name}`} />}
    </div>
  );
}

export default function App() {
  return (
    <CommerceProvider>
      <SwivtApp />
    </CommerceProvider>
  );
}
