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

type Workspace = "customer" | "restaurant" | "rider" | "admin" | "institution" | "catering";
type CustomerPage =
  | "home"
  | "explore"
  | "orders"
  | "offers"
  | "saved"
  | "profile"
  | "restaurant"
  | "cart"
  | "checkout"
  | "tracking";

const workspaces: { id: Workspace; label: string; eyebrow: string; icon: LucideIcon }[] = [
  { id: "customer", label: "Food delivery", eyebrow: "Personal", icon: ShoppingBag },
  { id: "restaurant", label: "Restaurant Hub", eyebrow: "Basil & Bloom", icon: Store },
  { id: "rider", label: "Rider", eyebrow: "Delivery partner", icon: Bike },
  { id: "admin", label: "Operations", eyebrow: "SWIVT platform", icon: LayoutDashboard },
  { id: "institution", label: "SWIVT for Work", eyebrow: "Acme Malawi", icon: UsersRound },
  { id: "catering", label: "Catering", eyebrow: "Events & groups", icon: UtensilsCrossed },
];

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
    eyebrow: "Tuesday, 18 June",
    title: "Good morning, Thandi",
    subtitle: "Your kitchen is performing 12% better than last Tuesday.",
  },
  rider: {
    eyebrow: "Delivery partner",
    title: "Ready to ride, Chikondi?",
    subtitle: "Demand is high around City Centre for the next 45 minutes.",
  },
  admin: {
    eyebrow: "Live operations · Malawi",
    title: "Platform overview",
    subtitle: "A real-time view of orders, partners and platform health.",
  },
  institution: {
    eyebrow: "Acme Malawi workspace",
    title: "Meals that work around your team",
    subtitle: "Plan, approve and manage meals across every office and schedule.",
  },
  catering: {
    eyebrow: "SWIVT Gather",
    title: "Make the table memorable",
    subtitle: "Curated caterers and effortless planning for every kind of gathering.",
  },
};

function Mark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="brand">
      <span className="brand-mark">
        <Zap size={18} strokeWidth={2.8} />
      </span>
      {!compact && <span>SWIVT</span>}
    </div>
  );
}

function WorkspacePicker({
  workspace,
  setWorkspace,
}: {
  workspace: Workspace;
  setWorkspace: (v: Workspace) => void;
}) {
  const [open, setOpen] = useState(false);
  const active = workspaces.find((item) => item.id === workspace)!;
  return (
    <div className="workspace-picker">
      <button className="workspace-trigger" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="workspace-icon">
          <active.icon size={18} />
        </span>
        <span>
          <small>{active.eyebrow}</small>
          <b>{active.label}</b>
        </span>
        <ChevronDown size={16} className={open ? "rotate" : ""} />
      </button>
      {open && (
        <div className="workspace-menu">
          <div className="menu-label">Switch workspace</div>
          {workspaces.map((item) => (
            <button
              key={item.id}
              className={workspace === item.id ? "selected" : ""}
              onClick={() => {
                setWorkspace(item.id);
                setOpen(false);
              }}
            >
              <item.icon size={18} />
              <span>
                <b>{item.label}</b>
                <small>{item.eyebrow}</small>
              </span>
              {workspace === item.id && <Check size={16} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Header({
  workspace,
  setWorkspace,
  cart,
  page,
  setPage,
  openPanel,
}: {
  workspace: Workspace;
  setWorkspace: (v: Workspace) => void;
  cart: number;
  page: CustomerPage;
  setPage: (v: CustomerPage) => void;
  openPanel: (v: "notifications" | "profile") => void;
}) {
  return (
    <header className="topbar">
      <div className="header-inner">
        <Mark />
        <nav className="desktop-nav">
          <button
            className={page === "home" || page === "explore" ? "active" : ""}
            onClick={() => setPage("home")}
          >
            Discover
          </button>
          <button
            className={page === "orders" || page === "tracking" ? "active" : ""}
            onClick={() => setPage("orders")}
          >
            Orders
          </button>
          <button className={page === "offers" ? "active" : ""} onClick={() => setPage("offers")}>
            Offers
          </button>
          <button className={page === "saved" ? "active" : ""} onClick={() => setPage("saved")}>
            Saved
          </button>
        </nav>
        <div className="header-actions">
          <WorkspacePicker workspace={workspace} setWorkspace={setWorkspace} />
          <button
            className="icon-button"
            aria-label="Notifications"
            onClick={() => openPanel("notifications")}
          >
            <Bell size={20} />
            <i />
          </button>
          <button className="cart-button" onClick={() => setPage("cart")}>
            <ShoppingBag size={19} />
            <span>Cart</span>
            {cart > 0 && <b>{cart}</b>}
          </button>
          <button className="avatar" onClick={() => openPanel("profile")}>
            TM
          </button>
        </div>
      </div>
    </header>
  );
}

function RestaurantCard({
  item,
  onOpen,
}: {
  item: (typeof restaurants)[number];
  onOpen: () => void;
}) {
  const commerce = useCommerce();
  const liked = commerce.saved.includes(item.name);
  return (
    <article
      className="restaurant-card"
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
      <div className="restaurant-image">
        <img src={item.image} alt="" />
        <span className="image-tag">{item.tag}</span>
        <button
          className={liked ? "like liked" : "like"}
          onClick={(event) => {
            event.stopPropagation();
            commerce.toggleSaved(item.name);
          }}
          aria-label={`${liked ? "Unsave" : "Save"} ${item.name}`}
          aria-pressed={liked}
        >
          <Heart size={19} fill={liked ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="card-body">
        <div className="card-title">
          <h3>{item.name}</h3>
          <span>
            <Star size={14} fill="currentColor" /> {item.rating}
          </span>
        </div>
        <p>{item.cuisine}</p>
        <div className="meta">
          <span>
            <Clock3 size={15} /> {item.time}
          </span>
          <span className="dot">·</span>
          <span>{item.fee} delivery</span>
        </div>
      </div>
    </article>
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
  const categories = [
    "All",
    "Local favourites",
    "Burgers",
    "Healthy",
    "Pizza",
    "Asian",
    "Desserts",
  ];
  return (
    <main>
      <section className="hero-wrap">
        <div className="hero">
          <div className="hero-copy">
            <div className="eyebrow light">
              <span /> Lilongwe’s favourites, delivered
            </div>
            <h1>
              Good food.
              <br />
              <em>Right on time.</em>
            </h1>
            <p>
              From neighbourhood favourites to new discoveries, get exactly what you’re craving.
            </p>
            <div className="search-box">
              <Search size={21} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => event.key === "Enter" && findFood()}
                placeholder="Search restaurants, dishes or cuisines"
              />
              <button onClick={findFood}>Find food</button>
            </div>
            <button
              className="delivery-line location-trigger"
              onClick={() => setChoosingLocation(true)}
            >
              <MapPin size={17} />
              <span>Deliver to</span>
              <b>{commerce.location}</b>
              <ChevronDown size={15} />
            </button>
          </div>
          <div className="hero-image">
            <img src="/assets/swivt-feast.png" alt="A generous table of freshly prepared food" />
            <div className="floating-status">
              <span>
                <Clock3 size={18} />
              </span>
              <div>
                <small>Average delivery</small>
                <b>24 minutes</b>
              </div>
            </div>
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
                {commerce.location === item.address ? <Check size={17} /> : <MapPin size={17} />}
              </button>
            ))}
          </div>
        </Dialog>
      )}

      <section className="content-shell">
        <div className="category-row">
          {categories.map((item) => (
            <button
              key={item}
              onClick={() => setCategory(item)}
              className={category === item ? "active" : ""}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="section-heading">
          <div>
            <span className="section-kicker">CURATED FOR YOU</span>
            <h2>Popular around Lilongwe</h2>
          </div>
          <button onClick={() => setPage("explore")}>
            See all <ArrowRight size={17} />
          </button>
        </div>
        <div className="restaurant-grid">
          {categoryRestaurants.map((item) => (
            <RestaurantCard key={item.name} item={item} onOpen={() => setPage("restaurant")} />
          ))}
        </div>
        {!categoryRestaurants.length && (
          <div className="module-empty">
            <UtensilsCrossed size={25} />
            <p>No {category.toLowerCase()} restaurants in this demo area yet.</p>
            <button onClick={() => setCategory("All")}>Show all restaurants</button>
          </div>
        )}

        <div className="offer-banner">
          <div>
            <span className="offer-label">SWIVT WEEK</span>
            <h2>
              Good lunch.
              <br />
              Better price.
            </h2>
            <p>Save 20% on selected lunch spots all week.</p>
            <button onClick={() => setPage("offers")}>
              Explore offers <ArrowRight size={17} />
            </button>
          </div>
          <div className="offer-orbit">
            <span>
              20%<small>OFF</small>
            </span>
          </div>
        </div>

        <div className="section-heading meals-heading">
          <div>
            <span className="section-kicker">QUICK PICKS</span>
            <h2>What are you craving?</h2>
          </div>
          <button onClick={() => setPage("restaurant")}>
            Browse menu <ArrowRight size={17} />
          </button>
        </div>
        <div className="meal-grid">
          {meals.map((meal) => (
            <article className="meal-card" key={meal.name}>
              <img src={meal.image} alt="" />
              <div>
                <small>{meal.place}</small>
                <h3>{meal.name}</h3>
                <b>MWK {meal.price.toLocaleString()}</b>
              </div>
              <button onClick={() => addToCart(meal)} aria-label={`Customize ${meal.name}`}>
                <Plus size={19} />
              </button>
            </article>
          ))}
        </div>
      </section>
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
              kicker="MOST LOVED"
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
          kicker={isCheckout ? "ONE LAST STEP" : "YOUR ORDER"}
          title={isCheckout ? "Checkout" : "Your cart"}
          copy={
            isCheckout
              ? "Confirm where and how you’d like your order delivered."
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
                    <textarea placeholder="Gate code, landmark or special instructions..." />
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
            <small>ESTIMATED ARRIVAL</small>
            <strong>12:42 PM</strong>
            <span>18 minutes away</span>
          </div>
        </div>
        <aside className="tracking-panel">
          <button className="back-link" onClick={() => setPage("orders")}>
            <ChevronRight size={17} /> All orders
          </button>
          <span className="status-pill">ON THE WAY</span>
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
            <small>DELIVERY CODE</small>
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
      "DISCOVER",
      "Explore Lilongwe",
      "Find your next favourite from restaurants delivering near you.",
    ],
    orders: [
      "ORDER HISTORY",
      "Your orders",
      "Track active deliveries or bring back an old favourite.",
    ],
    offers: [
      "SAVE MORE",
      "Offers made for you",
      "Fresh promotions from restaurants you already love.",
    ],
    saved: [
      "YOUR COLLECTION",
      "Saved favourites",
      "Your shortcuts to memorable meals and trusted restaurants.",
    ],
    profile: [
      "YOUR ACCOUNT",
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
              <span className="map-city">LILONGWE</span>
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
              <span className="status-pill">ON THE WAY</span>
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
              <span>LIMITED OFFER</span>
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
          <h2>Keep your favourites close.</h2>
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
      ["MWK 842k", "Today’s revenue", "+12.4%"],
      ["48", "Orders today", "+8.2%"],
      ["22 min", "Avg. prep time", "-3 min"],
      ["4.8", "Customer rating", "+0.2"],
    ],
    title: "Order activity",
    action: "Manage orders",
  },
  admin: {
    metrics: [
      ["2,841", "Orders today", "+18.3%"],
      ["MWK 48.2m", "Platform volume", "+11.2%"],
      ["264", "Active riders", "+6.8%"],
      ["96.8%", "On-time delivery", "+1.4%"],
    ],
    title: "Marketplace activity",
    action: "Open live ops",
  },
  institution: {
    metrics: [
      ["84", "Meals this week", "+12"],
      ["MWK 1.28m", "June spend", "68% budget"],
      ["4", "Active schedules", "On track"],
      ["126", "Team members", "+8"],
    ],
    title: "Upcoming meal schedule",
    action: "Create group order",
  },
};

function Dashboard({ type }: { type: "restaurant" | "admin" | "institution" }) {
  const data = dashboardData[type];
  const baseBars = [34, 48, 43, 64, 58, 79, 72, 88, 68, 84, 92, 78];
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
  const bars = baseBars.map((height, index) =>
    period === "Today"
      ? Math.max(15, height - (index % 3) * 12)
      : period === "This month"
        ? Math.min(96, height + (index % 4) * 6)
        : height,
  );
  const [showPeriods, setShowPeriods] = useState(false);
  const defaultAction =
    type === "restaurant" ? "Orders" : type === "admin" ? "Live orders" : "Group orders";
  return (
    <div className="dashboard-page">
      <DashboardSide type={type} active={active} setActive={setActive} />
      <main className="dash-main">
        <div className="dash-top">
          <div>
            <span className="section-kicker">{workspaceCopy[type].eyebrow}</span>
            <h1>{active === "Overview" ? workspaceCopy[type].title : active}</h1>
            <p>
              {active === "Overview"
                ? workspaceCopy[type].subtitle
                : `Manage ${active.toLowerCase()} across your ${type} workspace.`}
            </p>
          </div>
          <button className="primary-action" onClick={() => setActive(defaultAction)}>
            <Plus size={18} /> {data.action}
          </button>
        </div>
        {active !== "Overview" ? (
          operationsPages.includes(active) || (active === "Settings" && type === "admin") ? (
            <Suspense
              fallback={
                <div className="page-loading">
                  <span />
                  <p>Opening workspace…</p>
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
            <div className="metric-grid">
              {data.metrics.map(([value, label, trend], i) => (
                <div className="metric" key={label}>
                  <div className={`metric-icon m${i}`}>
                    <TrendingUp size={19} />
                  </div>
                  <small>{label}</small>
                  <strong>{value}</strong>
                  <span>{trend}</span>
                </div>
              ))}
            </div>
            <div className="dash-grid">
              <section className="chart-card">
                <div className="panel-heading">
                  <div>
                    <h2>{data.title}</h2>
                    <p>{period} · Sample activity</p>
                  </div>
                  <button onClick={() => setShowPeriods(!showPeriods)} className="period-button">
                    {period} <ChevronDown size={15} />
                  </button>
                  {showPeriods && (
                    <div className="period-menu">
                      {["Today", "This week", "This month"].map((item) => (
                        <button
                          key={item}
                          onClick={() => {
                            setPeriod(item);
                            setShowPeriods(false);
                          }}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="chart">
                  <div className="chart-y">
                    <span>120</span>
                    <span>80</span>
                    <span>40</span>
                    <span>0</span>
                  </div>
                  <div className="bars">
                    {bars.map((h, i) => (
                      <div key={i}>
                        <span style={{ height: `${h}%` }} className={i === 10 ? "peak" : ""} />
                      </div>
                    ))}
                  </div>
                </div>
                <div className="chart-labels">
                  {(period === "Today"
                    ? ["8 AM", "12 PM", "4 PM", "8 PM"]
                    : period === "This month"
                      ? ["Week 1", "Week 2", "Week 3", "Week 4"]
                      : ["Mon", "Wed", "Fri", "Sun"]
                  ).map((label) => (
                    <span key={label}>{label}</span>
                  ))}
                </div>
              </section>
              <section className="live-card">
                <div className="panel-heading">
                  <div>
                    <h2>{type === "institution" ? "Upcoming" : "Live now"}</h2>
                    <p>
                      {type === "restaurant"
                        ? "8 orders in progress"
                        : type === "admin"
                          ? "Platform pulse"
                          : "Next 7 days"}
                    </p>
                  </div>
                  <span className="live-dot">LIVE</span>
                </div>
                {[
                  [
                    "12:30",
                    type === "institution" ? "Team lunch · 42 meals" : "Order #SW-2841",
                    "In progress",
                  ],
                  [
                    "13:15",
                    type === "institution" ? "Client meeting · 12 meals" : "Order #SW-2840",
                    "Preparing",
                  ],
                  [
                    "18:00",
                    type === "institution" ? "Friday social · 68 meals" : "Order #SW-2839",
                    "Ready",
                  ],
                ].map((row) => (
                  <button
                    className="order-row"
                    key={row[1]}
                    onClick={() => setActive(defaultAction)}
                  >
                    <span>{row[0]}</span>
                    <div>
                      <b>{row[1]}</b>
                      <small>{row[2]}</small>
                    </div>
                    <ChevronRight size={17} />
                  </button>
                ))}
                <button className="full-link" onClick={() => setActive(defaultAction)}>
                  View all activity <ArrowRight size={16} />
                </button>
              </section>
            </div>
          </>
        )}
      </main>
    </div>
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
            placeholder={`Search ${active.toLowerCase()}...`}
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
}: {
  type: "restaurant" | "admin" | "institution";
  active: string;
  setActive: (v: string) => void;
}) {
  const links =
    type === "restaurant"
      ? [
          [LayoutDashboard, "Overview"],
          [ShoppingBag, "Orders"],
          [UtensilsCrossed, "Menu"],
          [BarChart3, "Analytics"],
          [WalletCards, "Payouts"],
          [UsersRound, "Team"],
          [Store, "Branches"],
          [Zap, "Promotions"],
          [Star, "Reviews"],
          [PackageCheck, "Reports"],
          [Settings, "Settings"],
        ]
      : type === "admin"
        ? [
            [LayoutDashboard, "Overview"],
            [ShoppingBag, "Live orders"],
            [UsersRound, "Customers"],
            [Store, "Restaurants"],
            [Bike, "Riders"],
            [CircleDollarSign, "Finance"],
            [PackageCheck, "Verification"],
            [CreditCard, "Refunds"],
            [MessageCircle, "Complaints"],
            [MapPin, "Delivery zones"],
            [UsersRound, "Institutions"],
            [UtensilsCrossed, "Catering partners"],
            [Store, "Suppliers"],
            [ShieldCheck, "Permissions"],
            [BarChart3, "Reports"],
            [Clock3, "Audit logs"],
            [Zap, "Integrations"],
            [Settings, "Settings"],
          ]
        : [
            [LayoutDashboard, "Overview"],
            [CalendarDays, "Meal plans"],
            [ShoppingBag, "Orders"],
            [UsersRound, "Members"],
            [CreditCard, "Billing"],
            [UsersRound, "Group orders"],
            [MapPin, "Locations"],
            [BarChart3, "Reports"],
            [Settings, "Settings"],
          ];
  return (
    <aside className="dash-side">
      <Mark />
      <div className="side-workspace">
        <span>{type === "restaurant" ? "BB" : type === "admin" ? "SO" : "AM"}</span>
        <div>
          <small>{workspaceCopy[type].eyebrow}</small>
          <b>
            {type === "restaurant"
              ? "Area 10 branch"
              : type === "admin"
                ? "Operations HQ"
                : "Corporate plan"}
          </b>
        </div>
        <ChevronDown size={15} />
      </div>
      <nav>
        {links.map(([Icon, label], i) => (
          <button
            key={label as string}
            className={active === label ? "active" : ""}
            onClick={() => setActive(label as string)}
          >
            <Icon size={19} />
            {label as string}
            {label === "Live orders" && <span>24</span>}
          </button>
        ))}
      </nav>
      <div className="side-bottom">
        <button onClick={() => setActive("Settings")}>
          <Settings size={19} /> Settings
        </button>
        <div className="side-profile">
          <span>TM</span>
          <div>
            <b>Thandi Moyo</b>
            <small>Workspace admin</small>
          </div>
          <Menu size={17} />
        </div>
      </div>
    </aside>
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
                <h1>Moni, Chikondi</h1>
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
                  <small>TODAY’S EARNINGS</small>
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
                        <Zap size={15} fill="currentColor" /> NEW REQUEST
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
              <span className="section-kicker">SWIVT GATHER</span>
              <h1>
                Good food brings
                <br />
                people <em>together.</em>
              </h1>
              <p>
                From intimate dinners to milestone celebrations, discover trusted caterers who make
                every gathering effortless.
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
                    <small>EVENT DATE</small>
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
                    <small>GUESTS</small>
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
                <span className="section-kicker">HANDPICKED</span>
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
                  <span>0{i + 1}</span>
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
                      <small>VERIFIED CATERER</small>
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

function UtilityPanel({
  type,
  close,
  goProfile,
  goPage,
}: {
  type: "notifications" | "profile";
  close: () => void;
  goProfile: (section?: string) => void;
  goPage: (page: CustomerPage) => void;
}) {
  return (
    <div className="panel-backdrop" onClick={close}>
      <aside className="utility-panel" onClick={(event) => event.stopPropagation()}>
        <div className="utility-head">
          <div>
            <span className="section-kicker">
              {type === "notifications" ? "LATEST UPDATES" : "PERSONAL ACCOUNT"}
            </span>
            <h2>{type === "notifications" ? "Notifications" : "Thandi Moyo"}</h2>
          </div>
          <button onClick={close}>
            <X size={20} />
          </button>
        </div>
        {type === "notifications" ? (
          <div className="notification-list">
            {[
              [PackageCheck, "Your order is on the way", "Chikondi is 18 minutes away.", "Now"],
              [Zap, "20% off lunch today", "Use SWIVTLUNCH before 3 PM.", "1h"],
              [Star, "You earned 120 points", "Your rewards balance is now 2,840.", "Yesterday"],
            ].map(([Icon, title, text, time], index) => (
              <button
                key={title as string}
                onClick={() =>
                  index === 0
                    ? goPage("tracking")
                    : index === 1
                      ? goPage("offers")
                      : goProfile("SWIVT rewards")
                }
              >
                <span>
                  <Icon size={18} />
                </span>
                <div>
                  <b>{title as string}</b>
                  <p>{text as string}</p>
                </div>
                <small>{time as string}</small>
              </button>
            ))}
          </div>
        ) : (
          <div className="profile-panel">
            <div className="large-avatar">TM</div>
            <h3>Thandi Moyo</h3>
            <p>thandi@swivt.mw · +265 991 234 567</p>
            <button onClick={() => goProfile()}>
              Manage account <ArrowRight size={16} />
            </button>
            <button onClick={() => goProfile("SWIVT rewards")}>
              SWIVT rewards <b>2,840 pts</b>
            </button>
            <button onClick={() => goProfile("Help & support")}>
              Help & support <ChevronRight size={16} />
            </button>
            <button onClick={close}>Close panel</button>
          </div>
        )}
      </aside>
    </div>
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
      {
        <Header
          workspace={workspace}
          setWorkspace={changeWorkspace}
          cart={cart}
          page={page}
          setPage={(next) => {
            setPage(next);
          }}
          openPanel={setPanel}
        />
      }
      {workspace === "customer" && page === "home" && (
        <CustomerHome addToCart={addToCart} setPage={setPage} />
      )}
      {workspace === "customer" && page !== "home" && (
        <CustomerSubPage page={page} setPage={setPage} cart={cart} />
      )}
      {isDash && <Dashboard key={workspace} type={workspace} />}
      {workspace === "rider" && <RiderView />}
      {workspace === "catering" && <CateringView />}
      {workspace === "customer" && <BottomNav page={page} setPage={setPage} />}
      {isDash && (
        <button className="mobile-workspace" onClick={() => changeWorkspace("customer")}>
          <Home size={18} /> Customer home
        </button>
      )}
      {panel && (
        <UtilityPanel
          type={panel}
          close={() => setPanel(null)}
          goProfile={(section = "") => {
            setPanel(null);
            route.navigate("customer", "profile", section);
          }}
          goPage={(page) => {
            setPanel(null);
            setPage(page);
          }}
        />
      )}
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
