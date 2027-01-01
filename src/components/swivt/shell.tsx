"use client";

import { useSyncExternalStore } from "react";
import {
  ArrowRight,
  Bell,
  ChevronRight,
  Compass,
  Heart,
  ReceiptText,
  ShoppingBasket,
  Tag,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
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

export type CustomerPage =
  | "home"
  | "explore"
  | "orders"
  | "notifications"
  | "offers"
  | "saved"
  | "profile"
  | "help"
  | "restaurant"
  | "cart"
  | "checkout";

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

/** Each tab, with the pages it stands for. */
const tabs: [LucideIcon, string, CustomerPage, CustomerPage[]][] = [
  [Compass, "Home", "home", ["home", "explore", "restaurant", "cart", "checkout"]],
  [ReceiptText, "Orders", "orders", ["orders"]],
  [Tag, "Offers", "offers", ["offers"]],
  [Heart, "Saved", "saved", ["saved"]],
];
const phoneTabs: typeof tabs = [...tabs, [UserRound, "Account", "profile", ["profile", "help"]]];

const tabLabel = (label: string, orders: number) =>
  label === "Orders" && orders ? `Orders, ${orders} in progress` : label;

/** A count on the corner of an icon. */
function CountBadge({ count, className }: { count: number; className: string }) {
  return count > 0 ? (
    <span
      className={cn(
        "absolute grid place-items-center rounded-full bg-brand px-1 font-semibold text-black tabular-nums",
        className,
      )}
    >
      {count}
    </span>
  ) : null;
}

function watchScroll(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}

/** Clear at rest, frosted glass once the page scrolls under it. */
export function Header({
  cart,
  news,
  orders,
  page,
  setPage,
  openPanel,
}: {
  cart: number;
  /** Notifications that weren't read. */
  news: number;
  /** Orders in progress. */
  orders: number;
  page: CustomerPage;
  setPage: (v: CustomerPage) => void;
  openPanel: () => void;
}) {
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
        <nav className="ml-4 hidden items-center gap-1 rounded-full border border-border bg-foreground/4 p-1 md:flex lg:ml-8">
          {tabs.map(([Icon, label, target, match]) => {
            const on = match.includes(page);
            return (
              <button
                key={label}
                onClick={() => setPage(target)}
                aria-label={tabLabel(label, orders)}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "flex h-9 items-center gap-2 rounded-full px-4 text-sm transition-colors duration-200",
                  on ? "bg-brand font-medium text-black" : "text-[#5e5d55] hover:text-foreground",
                )}
              >
                <Icon className="hidden size-4 lg:block" strokeWidth={1.75} />
                {label}
                {label === "Orders" && (
                  <CountBadge
                    count={orders}
                    className={cn("static h-5 min-w-5 text-[11px]", on && "bg-black text-white")}
                  />
                )}
              </button>
            );
          })}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <DeliverTo className="mr-2 hidden w-[190px] lg:flex" />
          {session.user && (
            <button
              onClick={() => setPage("notifications")}
              aria-label={news ? `Notifications, ${news} unread` : "Notifications"}
              aria-current={page === "notifications" ? "page" : undefined}
              className={coin}
            >
              <Bell className="size-5" strokeWidth={1.75} />
              <CountBadge
                count={news}
                className="-top-1 -right-1 h-[22px] min-w-[22px] border-2 border-background text-[11px]"
              />
            </button>
          )}
          <button
            onClick={() => setPage("cart")}
            aria-label={cart ? `Cart, ${cart} ${cart === 1 ? "item" : "items"}` : "Cart"}
            className={coin}
          >
            <ShoppingBasket className="size-5" strokeWidth={1.75} />
            <CountBadge
              count={cart}
              className="-top-1 -right-1 h-[22px] min-w-[22px] border-2 border-background text-[11px]"
            />
          </button>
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
  orders,
  page,
  setPage,
}: {
  orders: number;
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
            aria-label={tabLabel(label, orders)}
            aria-current={on ? "page" : undefined}
            className={cn(
              "flex h-[50px] items-center gap-2 rounded-full text-[15px] font-medium transition-colors duration-200",
              on ? "bg-brand px-5 text-black" : "px-3.5 text-[#5e5d55]",
            )}
          >
            <span className="relative">
              <Icon className="size-[21px]" strokeWidth={1.75} />
              {label === "Orders" && (
                <CountBadge
                  count={orders}
                  className={cn(
                    "-top-2 -right-2.5 h-[18px] min-w-[18px] text-[10px]",
                    on && "bg-black text-white",
                  )}
                />
              )}
            </span>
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
  goHelp,
}: {
  open: boolean;
  close: () => void;
  goHelp: () => void;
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
            {["Account settings", "Addresses", "Help"].map((label) => (
              <button
                key={label}
                onClick={() => (label === "Help" ? goHelp() : goProfile(label))}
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
