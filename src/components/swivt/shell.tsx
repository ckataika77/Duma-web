"use client";

import { useSyncExternalStore } from "react";
import {
  ArrowRight,
  Check,
  ChevronRight,
  ChevronsUpDown,
  Compass,
  Heart,
  LayoutDashboard,
  LayoutGrid,
  ReceiptText,
  ShoppingBag,
  ShoppingBasket,
  Store,
  Tag,
  UserRound,
  UsersRound,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { DeliverTo } from "./live/Addresses";
import { initials } from "./live/kit";
import { useSession } from "./live/Session";

export type Workspace = "customer" | "restaurant" | "admin" | "institution" | "catering";
export type CustomerPage =
  | "home"
  | "explore"
  | "orders"
  | "offers"
  | "saved"
  | "profile"
  | "restaurant"
  | "cart";

export const workspaces: { id: Workspace; label: string; eyebrow: string; icon: LucideIcon }[] = [
  { id: "customer", label: "Food delivery", eyebrow: "Personal", icon: ShoppingBag },
  { id: "restaurant", label: "Restaurant Hub", eyebrow: "For restaurants", icon: Store },
  { id: "admin", label: "Operations", eyebrow: "For administrators", icon: LayoutDashboard },
  { id: "institution", label: "DumaBuy for Work", eyebrow: "For organisations", icon: UsersRound },
  { id: "catering", label: "Catering", eyebrow: "Events & groups", icon: UtensilsCrossed },
];

export function Logo({ className = "h-8" }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/assets/dumabuy.png"
      alt="DumaBuy"
      width={575}
      height={168}
      className={cn("w-auto", className)}
    />
  );
}

const coin =
  "relative grid size-11 shrink-0 place-items-center rounded-full border border-border bg-card transition duration-150 hover:border-foreground/25 active:scale-[0.94]";

export function WorkspaceSwitcher({
  workspace,
  setWorkspace,
  compact = false,
}: {
  workspace: Workspace;
  setWorkspace: (v: Workspace) => void;
  /** A round button for the customer header, in place of the dashboards' labelled one. */
  compact?: boolean;
}) {
  const active = workspaces.find((item) => item.id === workspace)!;
  return (
    <DropdownMenu>
      {compact ? (
        <DropdownMenuTrigger aria-label="Switch workspace" className={coin}>
          <LayoutGrid className="size-[19px]" strokeWidth={1.75} />
        </DropdownMenuTrigger>
      ) : (
        <DropdownMenuTrigger
          render={
            <Button
              variant="outline"
              className="h-10 w-full gap-2.5 rounded-lg bg-sidebar px-3 text-left font-normal"
            />
          }
        >
          <active.icon className="size-4 text-muted-foreground" strokeWidth={1.5} />
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate text-[13px] font-medium text-foreground">{active.label}</span>
            <span className="truncate text-xs text-muted-foreground">{active.eyebrow}</span>
          </span>
          <ChevronsUpDown className="ml-auto size-4 text-muted-foreground" strokeWidth={1.5} />
        </DropdownMenuTrigger>
      )}
      <DropdownMenuContent align={compact ? "end" : "start"} className="w-64">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Switch workspace</DropdownMenuLabel>
          {workspaces.map((item) => (
            <DropdownMenuItem
              key={item.id}
              onClick={() => setWorkspace(item.id)}
              className="gap-2.5 py-2"
            >
              <item.icon className="size-4 text-muted-foreground" strokeWidth={1.5} />
              <span className="flex flex-col leading-tight">
                <span className="text-[13px] text-foreground">{item.label}</span>
                <span className="text-xs text-muted-foreground">{item.eyebrow}</span>
              </span>
              {workspace === item.id && <Check className="ml-auto size-4" strokeWidth={1.5} />}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Each tab, with the pages it stands for. */
const tabs: [LucideIcon, string, CustomerPage, CustomerPage[]][] = [
  [Compass, "Home", "home", ["home", "explore", "restaurant", "cart"]],
  [ReceiptText, "Orders", "orders", ["orders"]],
  [Tag, "Offers", "offers", ["offers"]],
  [Heart, "Saved", "saved", ["saved"]],
];
const phoneTabs: typeof tabs = [...tabs, [UserRound, "Account", "profile", ["profile"]]];

function watchScroll(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}

/** Clear at rest, frosted glass once the page scrolls under it. */
export function Header({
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
  openPanel: () => void;
}) {
  const customer = workspace === "customer";
  const session = useSession();
  const scrolled = useSyncExternalStore(
    watchScroll,
    () => window.scrollY > 8,
    () => false,
  );
  return (
    <header
      className={cn(
        "sticky top-0 z-40 rounded-b-[26px] border border-t-0 transition-colors duration-200",
        scrolled ? "border-border bg-background/60 backdrop-blur-[18px]" : "border-transparent",
      )}
    >
      <div className="mx-auto flex h-[72px] max-w-[1320px] items-center gap-2 px-5 lg:px-8">
        <button onClick={() => setPage("home")} aria-label="DumaBuy home" className="shrink-0">
          <Logo className="h-8 lg:h-9" />
        </button>
        {customer && (
          <nav className="ml-4 hidden items-center gap-1 rounded-full border border-border bg-foreground/4 p-1 md:flex lg:ml-8">
            {tabs.map(([Icon, label, target, match]) => {
              const on = match.includes(page);
              return (
                <button
                  key={label}
                  onClick={() => setPage(target)}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "flex h-9 items-center gap-2 rounded-full px-4 text-sm transition-colors duration-200",
                    on ? "bg-brand font-medium text-black" : "text-[#5e5d55] hover:text-foreground",
                  )}
                >
                  <Icon className="hidden size-4 lg:block" strokeWidth={1.75} />
                  {label}
                </button>
              );
            })}
          </nav>
        )}
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {customer && <DeliverTo className="mr-2 hidden w-[190px] lg:flex" />}
          <WorkspaceSwitcher workspace={workspace} setWorkspace={setWorkspace} compact />
          {customer && (
            <button
              onClick={() => setPage("cart")}
              aria-label={cart ? `Cart, ${cart} ${cart === 1 ? "item" : "items"}` : "Cart"}
              className={coin}
            >
              <ShoppingBasket className="size-5" strokeWidth={1.75} />
              {cart > 0 && (
                <span className="absolute -top-1 -right-1 grid h-[22px] min-w-[22px] place-items-center rounded-full border-2 border-background bg-brand px-1 text-[11px] font-semibold text-black tabular-nums">
                  {cart}
                </span>
              )}
            </button>
          )}
          {session.user ? (
            <button onClick={openPanel} aria-label="Account" className={coin}>
              <span className="text-[13px] font-semibold">{initials(session.user.name)}</span>
            </button>
          ) : (
            session.ready && (
              <Button
                className="h-11 px-4 text-sm font-semibold sm:px-5"
                onClick={() => session.openAuth("login")}
              >
                Sign in
              </Button>
            )
          )}
        </div>
      </div>
    </header>
  );
}

/** The app's floating nav: the current page is a labelled orange pill, the others icons. */
export function BottomNav({
  page,
  setPage,
}: {
  page: CustomerPage;
  setPage: (v: CustomerPage) => void;
}) {
  return (
    <nav className="fixed inset-x-0 bottom-5 z-40 mx-auto flex w-max items-center gap-0.5 rounded-full border border-foreground/15 bg-background/60 p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.1)] backdrop-blur-[18px] md:hidden">
      {phoneTabs.map(([Icon, label, target, match]) => {
        const on = match.includes(page);
        return (
          <button
            key={label}
            onClick={() => setPage(target)}
            aria-label={label}
            aria-current={on ? "page" : undefined}
            className={cn(
              "flex h-[50px] items-center gap-2 rounded-full text-[15px] font-medium transition-colors duration-200",
              on ? "bg-brand px-5 text-black" : "px-3.5 text-[#5e5d55]",
            )}
          >
            <Icon className="size-[21px]" strokeWidth={1.75} />
            {on && label}
          </button>
        );
      })}
    </nav>
  );
}

export function AccountPanel({
  open,
  close,
  goProfile,
}: {
  open: boolean;
  close: () => void;
  goProfile: (section: string) => void;
}) {
  const session = useSession();
  return (
    <Sheet open={open} onOpenChange={(next) => !next && close()}>
      <SheetContent className="w-full gap-0 p-0 sm:max-w-sm">
        <SheetHeader className="border-b border-border px-5 py-4">
          <SheetTitle className="text-base font-medium">
            {session.user?.name ?? "Your account"}
          </SheetTitle>
          <SheetDescription>
            {[session.user?.email, session.user?.phone].filter(Boolean).join(" · ")}
          </SheetDescription>
        </SheetHeader>
          <div className="flex flex-col p-2">
            {["Account settings", "Addresses", "Your restaurant", "Join a team"].map((label) => (
              <button
                key={label}
                onClick={() => goProfile(label)}
                className="flex h-12 items-center gap-3 rounded-[14px] px-3 text-left text-[15px] transition-colors duration-150 hover:bg-muted"
              >
                {label}
                <ChevronRight className="ml-auto size-4 text-muted-foreground" strokeWidth={1.5} />
              </button>
            ))}
            <Separator className="my-2" />
            <Button
              variant="ghost"
              className="justify-start px-3"
              onClick={() => {
                close();
                void session.signOut();
              }}
            >
              Sign out
              <ArrowRight className="ml-auto size-4" strokeWidth={1.5} />
            </Button>
          </div>
      </SheetContent>
    </Sheet>
  );
}
