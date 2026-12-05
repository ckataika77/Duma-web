"use client";

import type { ReactNode } from "react";
import {
  ArrowRight,
  Bell,
  Bike,
  Check,
  ChevronRight,
  ChevronsUpDown,
  LayoutDashboard,
  PackageCheck,
  ShoppingBag,
  Star,
  Store,
  Tag,
  UsersRound,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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

export type Workspace = "customer" | "restaurant" | "rider" | "admin" | "institution" | "catering";
export type CustomerPage =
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

export const workspaces: { id: Workspace; label: string; eyebrow: string; icon: LucideIcon }[] = [
  { id: "customer", label: "Food delivery", eyebrow: "Personal", icon: ShoppingBag },
  { id: "restaurant", label: "Restaurant Hub", eyebrow: "Basil & Bloom", icon: Store },
  { id: "rider", label: "Rider", eyebrow: "Delivery partner", icon: Bike },
  { id: "admin", label: "Operations", eyebrow: "SWIVT platform", icon: LayoutDashboard },
  { id: "institution", label: "SWIVT for Work", eyebrow: "Acme Malawi", icon: UsersRound },
  { id: "catering", label: "Catering", eyebrow: "Events & groups", icon: UtensilsCrossed },
];

/** The signature: order refs, times and codes set as a small mono ticket stub. */
export function Ticket({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("ticket", className)}>{children}</span>;
}

export function Mark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2 text-[17px] font-semibold text-foreground">
      <span
        aria-hidden
        className="block h-5 w-6 bg-brand [clip-path:polygon(22%_0,100%_0,78%_100%,0_100%)]"
      />
      {!compact && <span>SWIVT</span>}
    </span>
  );
}

export function WorkspaceSwitcher({
  workspace,
  setWorkspace,
  className,
  align = "end",
}: {
  workspace: Workspace;
  setWorkspace: (v: Workspace) => void;
  className?: string;
  align?: "start" | "end";
}) {
  const active = workspaces.find((item) => item.id === workspace)!;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            className={cn("h-10 gap-2.5 rounded-lg px-3 text-left font-normal", className)}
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
      <DropdownMenuContent align={align} className="w-64">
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
  openPanel: (v: "notifications" | "profile") => void;
}) {
  const customer = workspace === "customer";
  const links: [string, CustomerPage, CustomerPage[]][] = [
    ["Discover", "home", ["home", "explore", "restaurant"]],
    ["Orders", "orders", ["orders", "tracking"]],
    ["Offers", "offers", ["offers"]],
    ["Saved", "saved", ["saved"]],
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-8 px-6 lg:px-8">
        <button onClick={() => setPage("home")} aria-label="SWIVT home" className="shrink-0">
          <Mark />
        </button>
        {customer && (
          <nav className="hidden h-full items-center gap-1 md:flex">
            {links.map(([label, target, match]) => {
              const active = match.includes(page);
              return (
                <button
                  key={label}
                  onClick={() => setPage(target)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex h-full items-center px-3 text-sm transition-colors duration-150",
                    active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {label}
                  {active && <span className="absolute inset-x-3 bottom-0 h-0.5 bg-brand" />}
                </button>
              );
            })}
          </nav>
        )}
        <div className="ml-auto flex items-center gap-2">
          <WorkspaceSwitcher
            workspace={workspace}
            setWorkspace={setWorkspace}
            className="hidden w-52 sm:flex"
          />
          <Button
            variant="ghost"
            size="icon-lg"
            aria-label="Notifications, 1 unread"
            onClick={() => openPanel("notifications")}
            className="relative"
          >
            <Bell className="size-[18px]" strokeWidth={1.5} />
            <span className="absolute top-2 right-2 size-1.5 rounded-full bg-brand" />
          </Button>
          {customer && (
            <Button size="lg" className="h-10 gap-2 px-3.5" onClick={() => setPage("cart")}>
              <ShoppingBag className="size-4" strokeWidth={1.5} />
              Cart
              {cart > 0 && (
                <span className="font-mono text-xs tabular-nums text-primary-foreground/70">
                  {cart}
                </span>
              )}
            </Button>
          )}
          <button
            onClick={() => openPanel("profile")}
            aria-label="Account"
            className="rounded-full focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <Avatar className="size-9">
              <AvatarFallback className="bg-secondary text-xs font-medium text-foreground">
                TM
              </AvatarFallback>
            </Avatar>
          </button>
        </div>
      </div>
    </header>
  );
}

export function UtilitySheet({
  type,
  close,
  goProfile,
  goPage,
}: {
  type: "notifications" | "profile" | null;
  close: () => void;
  goProfile: (section?: string) => void;
  goPage: (page: CustomerPage) => void;
}) {
  const notifications: [LucideIcon, string, string, string, () => void][] = [
    [PackageCheck, "Your order is on the way", "Chikondi is 18 minutes away", "Now", () => goPage("tracking")],
    [Tag, "20% off lunch today", "Use SWIVTLUNCH before 3 PM", "1h", () => goPage("offers")],
    [Star, "You earned 120 points", "Your rewards balance is now 2,840", "Yesterday", () => goProfile("SWIVT rewards")],
  ];
  return (
    <Sheet open={type !== null} onOpenChange={(open) => !open && close()}>
      <SheetContent className="w-full gap-0 p-0 sm:max-w-sm">
        <SheetHeader className="border-b border-border px-5 py-4">
          <SheetTitle className="text-base font-medium">
            {type === "notifications" ? "Notifications" : "Thandi Moyo"}
          </SheetTitle>
          <SheetDescription>
            {type === "notifications" ? "Order updates and offers" : "thandi@swivt.mw · +265 991 234 567"}
          </SheetDescription>
        </SheetHeader>
        {type === "notifications" ? (
          <div className="flex flex-col p-2">
            {notifications.map(([Icon, title, text, time, go]) => (
              <button
                key={title}
                onClick={go}
                className="grid grid-cols-[32px_1fr_auto] items-start gap-3 rounded-lg px-3 py-3 text-left transition-colors duration-150 hover:bg-muted"
              >
                <span className="grid size-8 place-items-center rounded-md bg-muted text-muted-foreground">
                  <Icon className="size-4" strokeWidth={1.5} />
                </span>
                <span>
                  <span className="block text-sm font-medium">{title}</span>
                  <span className="block text-[13px] text-muted-foreground">{text}</span>
                </span>
                <span className="font-mono text-xs text-muted-foreground">{time}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="flex flex-col p-2">
            {[
              ["Manage account", () => goProfile(), null],
              ["SWIVT rewards", () => goProfile("SWIVT rewards"), "2,840 pts"],
              ["Help & support", () => goProfile("Help & support"), null],
            ].map(([label, go, meta]) => (
              <button
                key={label as string}
                onClick={go as () => void}
                className="flex h-11 items-center gap-3 rounded-lg px-3 text-left text-sm transition-colors duration-150 hover:bg-muted"
              >
                {label as string}
                <span className="ml-auto font-mono text-xs text-muted-foreground tabular-nums">
                  {meta as string}
                </span>
                <ChevronRight className="size-4 text-muted-foreground" strokeWidth={1.5} />
              </button>
            ))}
            <Separator className="my-2" />
            <Button variant="ghost" className="justify-start px-3" onClick={close}>
              Close
              <ArrowRight className="ml-auto size-4" strokeWidth={1.5} />
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
