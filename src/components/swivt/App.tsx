"use client";

import { useState } from "react";
import { CommerceProvider, useCommerce } from "./Commerce";
import { ProductDetails } from "./ProductDetails";
import { useRoute } from "./navigation";
import type { Restaurant } from "@/lib/types";
import { AccountSettings } from "./live/Account";
import { AddressBook } from "./live/Addresses";
import { AdminApplications, AdminDelivery, AdminLists, AdminRestaurants } from "./live/Admin";
import { Applications } from "./live/Application";
import { AuthDialog } from "./live/AuthDialog";
import { BranchesPage } from "./live/Branches";
import { CustomerHome } from "./live/Home";
import { Gate, InstitutionSettings, RestaurantOverview, RestaurantSettings } from "./live/Hub";
import { initials, kwacha, NotYet, ToastProvider } from "./live/kit";
import { MenuPage } from "./live/Menu";
import { SessionProvider, useSession } from "./live/Session";
import { Explore, RestaurantPage, Saved } from "./live/Storefront";
import { JoinTeam, TeamPage } from "./live/Team";
import {
  AccountPanel,
  BottomNav,
  Header,
  Logo,
  WorkspaceSwitcher,
  type CustomerPage,
  type Workspace,
} from "./shell";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Dialog } from "./Dialog";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bike,
  CalendarDays,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  Compass,
  CreditCard,
  LayoutDashboard,
  MapPin,
  MessageCircle,
  Minus,
  PackageCheck,
  Plus,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  UserRound,
  UsersRound,
  UtensilsCrossed,
  WalletCards,
  Zap,
  type LucideIcon,
} from "lucide-react";

const workspaceCopy: Record<
  Exclude<Workspace, "customer" | "catering">,
  { title: string; subtitle: string }
> = {
  restaurant: { title: "Your restaurant", subtitle: "Branches, menu and team at a glance" },
  admin: {
    title: "Platform overview",
    subtitle: "Restaurants, applications and delivery limits across DumaBuy",
  },
  institution: {
    title: "Your organisation",
    subtitle: "Plan, approve and pay for your team’s meals",
  },
};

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
  profile: ["Your account", "Your details, addresses and the places you work with."],
};
const accountSections: [LucideIcon, string, string][] = [
  [MapPin, "Addresses", "Where your food goes"],
  [Settings, "Account settings", "Name, email, phone, password and devices"],
  [Store, "Your restaurant", "Apply to list one on DumaBuy"],
  [PackageCheck, "Join a team", "Enter the code from an invitation"],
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
        <button className="back-link" onClick={() => setPage("profile")}>
          <ArrowLeft size={16} /> Back to profile
        </button>
        <PageIntro title={route.section} />
        {route.section === "Addresses" ? (
          <div className="live-account">
            <AddressBook />
          </div>
        ) : !session.user ? (
          session.ready && <SignInPrompt />
        ) : route.section === "Account settings" ? (
          <AccountSettings key={session.user.id} />
        ) : route.section === "Your restaurant" ? (
          <Applications />
        ) : (
          <JoinTeam />
        )}
      </main>
    );
  const [title, copy] = pageText[page];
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
          {!session.user && session.ready && <SignInPrompt />}
          <div className="settings-grid">
            {accountSections.map(([Icon, section, text]) => (
              <button key={section} onClick={() => route.navigate("customer", "profile", section)}>
                <Icon size={21} />
                <span>
                  <b>{section}</b>
                  <small>{text}</small>
                </span>
                <ChevronRight size={17} />
              </button>
            ))}
          </div>
        </>
      )}
    </main>
  );
}

function Cart({ explore }: { explore: () => void }) {
  const commerce = useCommerce();
  return (
    <main className="subpage narrow-page">
      <button className="back-link" onClick={explore}>
        <ArrowLeft size={16} /> Continue browsing
      </button>
      <PageIntro title="Your cart" />
      {!commerce.lines.length ? (
        <div className="empty-state">
          <ShoppingBag size={42} />
          <h2>Your cart is empty</h2>
          <p>Add something delicious from a nearby restaurant.</p>
          <button onClick={explore}>Explore restaurants</button>
        </div>
      ) : (
        <div className="checkout-layout">
          <section className="cart-items">
            {commerce.lines.map((line) => (
              <article key={line.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {line.image ? <img src={line.image} alt="" /> : <span />}
                <div>
                  <small>{line.from.name}</small>
                  <h3>{line.name}</h3>
                  <p>{[line.options, line.instructions].filter(Boolean).join(" · ")}</p>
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
      <button onClick={() => session.openAuth("login")}>Sign in</button>{" "}
      <button onClick={() => session.openAuth("register")}>Create an account</button>
    </div>
  );
}

function OrderSummary() {
  const { subtotal, address, from, quote } = useCommerce();
  const [choosing, setChoosing] = useState(false);
  const fee = quote.data?.eligible ? quote.data.fee_minor : null;
  const minimum = quote.data?.minimum_order_minor ?? 0;
  const problem = quote.error
    ? quote.error.message
    : quote.data && !quote.data.eligible
      ? `${from?.name} doesn’t deliver to this address.`
      : subtotal * 100 < minimum
        ? `${from?.name} delivers orders from ${kwacha(minimum)}.`
        : "";
  return (
    <aside className="order-summary">
      <h2>Order summary</h2>
      <div>
        <span>{address ? `Deliver to ${address.address}` : "No delivery address"}</span>
        <button className="live-link" onClick={() => setChoosing(true)}>
          {address ? "Change" : "Add"}
        </button>
      </div>
      <div>
        <span>Subtotal</span>
        <b>MWK {subtotal.toLocaleString()}</b>
      </div>
      <div>
        <span>Delivery fee</span>
        <b>{fee === null ? "–" : kwacha(fee)}</b>
      </div>
      <div className="summary-total">
        <span>Total</span>
        <strong>{kwacha(subtotal * 100 + (fee ?? 0))}</strong>
      </div>
      {problem && <p className="form-error">{problem}</p>}
      <small>Ordering isn’t open yet, so you can’t check out for now.</small>
      {choosing && (
        <Dialog title="Where should we deliver?" close={() => setChoosing(false)}>
          <AddressBook chosen={() => setChoosing(false)} />
        </Dialog>
      )}
    </aside>
  );
}

/** Sections the API has data for. */
const liveSections = {
  restaurant: ["Overview", "Menu", "Branches", "Team", "Settings"],
  admin: ["Overview", "Restaurants", "Verification", "Delivery zones", "Lists"],
  institution: ["Overview", "Members", "Settings"],
};
/** Sections it has nothing for yet, and what they are waiting on. */
const waitingSections: Record<keyof typeof liveSections, Record<string, string>> = {
  restaurant: {
    Orders: "New and past orders will appear here once customers can order.",
    Reviews: "What customers say will appear here once they can order.",
    Analytics: "Sales and order trends will appear here once orders come in.",
    Payouts: "Money paid to your restaurant will appear here once payments are on.",
    Promotions: "You’ll create offers here once DumaBuy supports them.",
    Reports: "Sales reports will appear here once orders come in.",
  },
  admin: {
    "Live orders": "Orders across DumaBuy will appear here once customers can order.",
    Customers: "Customer accounts will appear here once the API lists them.",
    Riders: "Riders will appear here once DumaBuy can manage them.",
    Finance: "Sales, commission and payouts will appear here once payments are on.",
    Refunds: "Refund requests will appear here once payments are on.",
    Complaints: "Customer complaints will appear here once they can be sent.",
    Permissions: "Administrator permissions will be managed here.",
    "Audit logs": "A history of administrator changes will appear here.",
    "Catering partners": "Caterers will appear here once catering opens.",
    Suppliers: "Suppliers will appear here once DumaBuy can manage them.",
    Integrations: "Payment and messaging connections will be managed here.",
    Reports: "Platform reports will appear here once orders come in.",
    Settings: "Platform settings will be managed here.",
  },
  institution: {
    "Meal plans": "Your team’s meal plans will appear here once ordering opens.",
    Orders: "Your organisation’s orders will appear here once ordering opens.",
    "Group orders": "You’ll start shared orders here once ordering opens.",
    Billing: "Invoices and budgets will appear here once payments are on.",
    Locations: "Your delivery locations will be managed here.",
    Reports: "Meal spending will appear here once orders come in.",
  },
};

function Dashboard({
  type,
  setWorkspace,
}: {
  type: "restaurant" | "admin" | "institution";
  setWorkspace: (v: Workspace) => void;
}) {
  const route = useRoute();
  const session = useSession();
  const live = liveSections[type];
  const waiting = waitingSections[type];
  const active = [...live, ...Object.keys(waiting)].includes(route.section) ? route.section : "Overview";
  const setActive = (section: string) => route.navigate(type, "home", section);
  const { restaurant, institution } = session;
  const place = type === "restaurant" ? restaurant?.name : type === "institution" ? institution?.name : "DumaBuy";
  const copy = workspaceCopy[type];
  return (
    <SidebarProvider className="min-h-svh">
      <DashboardSide type={type} active={active} setActive={setActive} setWorkspace={setWorkspace} />
      <SidebarInset className="bg-background">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/95 px-4 backdrop-blur-sm md:hidden">
          <SidebarTrigger />
          <Logo className="h-7" />
        </header>
        <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-6 py-8 lg:px-8">
          <Gate
            workspace={type}
            goProfile={(section) => route.navigate("customer", "profile", section)}
          >
            <div className="flex flex-col gap-1.5">
              {active !== "Overview" && (
                <p className="text-sm text-muted-foreground">{place}</p>
              )}
              <h1 className="text-[28px] leading-tight font-medium">
                {active === "Overview" ? (place ?? copy.title) : sectionTitle(type, active)}
              </h1>
              {active === "Overview" && (
                <p className="text-sm text-muted-foreground">{copy.subtitle}</p>
              )}
            </div>
            {type === "restaurant" && restaurant && restaurant.status !== "active" && (
              <p className="form-error">
                DumaBuy has marked this restaurant as {restaurant.status}, so you can look but not
                change anything.
              </p>
            )}
            {live.includes(active) ? (
              type === "admin" ? (
                <AdminSection active={active} open={setActive} />
              ) : type === "restaurant" ? (
                restaurant && (
                  <RestaurantSection key={restaurant.id} restaurant={restaurant} active={active} open={setActive} />
                )
              ) : (
                institution &&
                (active === "Members" ? (
                  <TeamPage
                    key={institution.id}
                    kind="institutions"
                    id={institution.id}
                    role={institution.my_membership?.role ?? "member"}
                    memberId={institution.my_membership?.id}
                  />
                ) : active === "Settings" ? (
                  <InstitutionSettings key={institution.id} institution={institution} />
                ) : (
                  <Shortcuts sections={["Members", "Settings"]} open={setActive} />
                ))
              )
            ) : (
              <NotYet title="Not available yet">{waiting[active]}</NotYet>
            )}
          </Gate>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

const sectionTitle = (type: string, section: string) =>
  type === "admin"
    ? ({ Verification: "Restaurant applications", "Delivery zones": "Delivery limits" }[section] ??
      section)
    : section;

function Shortcuts({ sections, open }: { sections: string[]; open: (section: string) => void }) {
  return (
    <div className="settings-grid">
      {sections.map((section) => (
        <button key={section} onClick={() => open(section)}>
          <ArrowRight size={18} />
          <span>
            <b>{sectionTitle("admin", section)}</b>
          </span>
          <ChevronRight size={17} />
        </button>
      ))}
    </div>
  );
}

function AdminSection({ active, open }: { active: string; open: (section: string) => void }) {
  if (active === "Restaurants") return <AdminRestaurants />;
  if (active === "Verification") return <AdminApplications />;
  if (active === "Delivery zones") return <AdminDelivery />;
  if (active === "Lists") return <AdminLists />;
  return <Shortcuts sections={["Restaurants", "Verification", "Delivery zones", "Lists"]} open={open} />;
}

function RestaurantSection({
  restaurant,
  active,
  open,
}: {
  restaurant: Restaurant;
  active: string;
  open: (section: string) => void;
}) {
  if (active === "Menu") return <MenuPage restaurant={restaurant} />;
  if (active === "Branches") return <BranchesPage restaurant={restaurant} />;
  if (active === "Settings") return <RestaurantSettings id={restaurant.id} />;
  if (active === "Team")
    return (
      <TeamPage
        kind="restaurants"
        id={restaurant.id}
        role={restaurant.my_membership?.role ?? ""}
        memberId={restaurant.my_membership?.id}
      />
    );
  return <RestaurantOverview restaurant={restaurant} open={open} />;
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
            ["Network", [[MapPin, "Delivery zones"], [Compass, "Lists"], [UtensilsCrossed, "Catering partners"], [Store, "Suppliers"], [Zap, "Integrations"], [BarChart3, "Reports"]]],
          ]
        : [
            ["Meals", [[LayoutDashboard, "Overview"], [CalendarDays, "Meal plans"], [ShoppingBag, "Orders"], [UsersRound, "Group orders"]]],
            ["Company", [[UsersRound, "Members"], [CreditCard, "Billing"], [MapPin, "Locations"], [BarChart3, "Reports"]]],
          ];
  const session = useSession();
  return (
    <Sidebar collapsible="offcanvas" className="border-r border-sidebar-border">
      <SidebarHeader className="gap-3 px-3 pt-4">
        <div className="flex h-8 items-center px-2">
          <Logo className="h-7" />
        </div>
        <WorkspaceSwitcher workspace={type} setWorkspace={setWorkspace} />
        {type === "restaurant" && session.restaurants.length > 1 && (
          <select
            aria-label="Restaurant"
            className="h-9 w-full rounded-lg border border-border bg-sidebar px-2 text-[13px]"
            value={session.restaurant?.id}
            onChange={(event) => session.choose(Number(event.target.value))}
          >
            {session.restaurants.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        )}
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
                    <span>{sectionTitle(type, item)}</span>
                  </SidebarMenuButton>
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
        {session.user && (
          <div className="flex items-center gap-2.5 px-2 pt-2">
            <Avatar className="size-8">
              <AvatarFallback className="bg-secondary text-xs font-medium text-foreground">
                {initials(session.user.name)}
              </AvatarFallback>
            </Avatar>
            <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{session.user.name}</span>
            <button className="text-xs text-muted-foreground hover:text-foreground" onClick={session.signOut}>
              Sign out
            </button>
          </div>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}

function CateringView() {
  return (
    <main className="subpage">
      <PageIntro title="Catering" copy="Food for gatherings, from small tables to big events." />
      <NotYet title="Catering isn’t open yet">
        Caterers and their packages will appear here once they can join DumaBuy.
      </NotYet>
    </main>
  );
}

function DumaApp() {
  const route = useRoute();
  const workspace = route.workspace as Workspace;
  const commerce = useCommerce();
  const cart = commerce.lines.reduce((sum, line) => sum + line.quantity, 0);
  const page = route.page as CustomerPage;
  const setPage = (next: CustomerPage) => route.navigate("customer", next);
  const [panel, setPanel] = useState(false);
  const isDash = workspace === "restaurant" || workspace === "admin" || workspace === "institution";
  const changeWorkspace = (next: Workspace) => {
    route.navigate(next);
  };
  const openRestaurant = (slug: string) => route.navigate("customer", "restaurant", slug);
  return (
    <div className={isDash ? "app" : "app duma"}>
      {!isDash && (
        <Header
          workspace={workspace}
          setWorkspace={changeWorkspace}
          cart={cart}
          page={page}
          setPage={setPage}
          openPanel={() => setPanel(true)}
        />
      )}
      {workspace === "customer" && page === "home" && (
        <CustomerHome openRestaurant={openRestaurant} explore={() => setPage("explore")} />
      )}
      {workspace === "customer" && page !== "home" && (
        <CustomerSubPage page={page} setPage={setPage} openRestaurant={openRestaurant} />
      )}
      {isDash && <Dashboard key={workspace} type={workspace} setWorkspace={changeWorkspace} />}
      {workspace === "catering" && <CateringView />}
      {workspace === "customer" && <BottomNav page={page} setPage={setPage} />}
      <AccountPanel
        open={panel}
        close={() => setPanel(false)}
        goProfile={(section) => {
          setPanel(false);
          route.navigate("customer", "profile", section);
        }}
      />
      {commerce.dish && <ProductDetails key={commerce.dish.item.id} />}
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
