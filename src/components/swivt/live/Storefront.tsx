"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  Bike,
  Clock3,
  Heart,
  MapPin,
  Plus,
  Search,
  ShoppingCart,
  Store,
  UtensilsCrossed,
} from "lucide-react";
import { api } from "@/lib/api";
import type {
  Availability,
  BranchMenu,
  Cuisine,
  KitchenCard,
  KitchenDetail,
  MenuDish,
  Quote,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { useCommerce, type Dish } from "../Commerce";
import { clock, Failed, initials, kilometres, kwacha, Loaded, moment, useApi } from "./kit";

type Open = (slug: string) => void;

/** Reads catalogue restaurants, around the delivery address once there is one. */
export function useKitchens(filters = "") {
  const { near } = useCommerce();
  return useApi<KitchenCard[]>(`catalog/restaurants?per_page=100${near && `&${near}`}${filters}`);
}

/** A time, with its date unless that is today. */
const soon = (iso: string) => {
  const [day, time] = moment(iso).split(", ");
  return moment(new Date().toISOString()).startsWith(day) ? time : `${day}, ${time}`;
};
const opening = (availability: Availability) =>
  availability.open_now
    ? availability.closes_at
      ? `Open until ${clock(availability.closes_at)}`
      : "Open now"
    : availability.next_opens_at
      ? `Opens ${soon(availability.next_opens_at)}`
      : "Closed";

const deliveryText = (quote: Quote | null) =>
  !quote
    ? "Add an address for the delivery fee"
    : !quote.eligible
      ? "Doesn’t deliver to you"
      : quote.fee_minor
        ? `${kwacha(quote.fee_minor)} delivery`
        : "Free delivery";

/** The same order, with the restaurants that are open ahead of the closed ones. */
export const openFirst = (kitchens: KitchenCard[]) =>
  [...kitchens].sort(
    (a, b) =>
      Number(b.best_branch?.availability.open_now ?? false) -
      Number(a.best_branch?.availability.open_now ?? false),
  );

const filters = ["Open now", "Free delivery", "Under 30 min", "Delivers to me"];
/** Whether a restaurant passes one of the filters, or none is chosen. */
export function fits({ best_branch: branch }: KitchenCard, filter: string) {
  const quote = branch?.delivery_quote;
  if (filter === "Open now") return Boolean(branch?.availability.open_now);
  if (filter === "Free delivery") return Boolean(quote?.eligible && !quote.fee_minor);
  if (filter === "Under 30 min")
    return Boolean(quote?.eligible && (quote.estimated_minutes ?? 99) < 30);
  if (filter === "Delivers to me") return Boolean(quote?.eligible);
  return true;
}

/** An outlined pill that fills with orange when it is on. */
const chip = (on: boolean) =>
  cn(
    "flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition duration-200 active:scale-[0.95]",
    on ? "border-transparent bg-brand text-black" : "border-input hover:border-foreground/30",
  );

export function FilterChips({
  filter,
  choose,
  children,
}: {
  filter: string;
  choose: (filter: string) => void;
  children?: ReactNode;
}) {
  const { near } = useCommerce();
  // Everything but opening times depends on where the food goes.
  return (
    <div className="scroll-row -mx-5 gap-2 px-5 lg:-mx-8 lg:px-8">
      {children}
      {(near ? filters : filters.slice(0, 1)).map((item) => (
        <button
          key={item}
          className={chip(filter === item)}
          aria-pressed={filter === item}
          onClick={() => choose(filter === item ? "" : item)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}

/** Logos drawn in white, which need a dark background to be seen. */
const darkLogos = ["amaryllis-hotel"];
const logoBack = (slug: string) => (darkLogos.includes(slug) ? "bg-[#3d1a5b]" : "bg-white");

/** A restaurant's logo on a coin, or its initials. */
function Coin({
  kitchen,
  className,
}: {
  kitchen: Pick<KitchenCard, "slug" | "name" | "logo_url">;
  className: string;
}) {
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-full",
        kitchen.logo_url ? logoBack(kitchen.slug) : "bg-muted font-semibold",
        className,
      )}
    >
      {kitchen.logo_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={kitchen.logo_url} alt="" className="size-full object-contain p-1" />
      ) : (
        initials(kitchen.name)
      )}
    </span>
  );
}

function SaveButton({ slug, name, className }: { slug: string; name: string; className?: string }) {
  const { saved, toggleSaved } = useCommerce();
  const on = saved.includes(slug);
  return (
    <button
      className={cn(
        "grid place-items-center rounded-full bg-black/45 text-white backdrop-blur-sm transition duration-150 hover:bg-black/60 active:scale-[0.92]",
        className,
      )}
      onClick={(event) => {
        event.stopPropagation();
        toggleSaved(slug);
      }}
      aria-label={`${on ? "Unsave" : "Save"} ${name}`}
      aria-pressed={on}
    >
      <Heart
        className={on ? "size-[18px] text-brand" : "size-[18px]"}
        strokeWidth={2}
        fill={on ? "currentColor" : "none"}
      />
    </button>
  );
}

/** Photo, name, time and fee. A closed restaurant's photo is grey, with when it opens. */
export function RestaurantCard({ item, open }: { item: KitchenCard; open: Open }) {
  const branch = item.best_branch;
  const quote = branch?.delivery_quote ?? null;
  const closed = branch && !branch.availability.open_now;
  return (
    <article
      className="group flex cursor-pointer flex-col overflow-hidden rounded-[18px] border border-border bg-card transition duration-200 outline-none hover:border-foreground/20 focus-visible:ring-3 focus-visible:ring-ring active:scale-[0.98] md:rounded-[22px]"
      role="link"
      tabIndex={0}
      aria-label={`View ${item.name}`}
      onKeyDown={(event) => {
        if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          open(item.slug);
        }
      }}
      onClick={() => open(item.slug)}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {item.cover_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.cover_url}
            alt=""
            loading="lazy"
            className={cn(
              "size-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]",
              closed && "opacity-60 grayscale",
            )}
          />
        ) : (
          <span className="grid size-full place-items-center text-muted-foreground">
            <UtensilsCrossed className="size-6" strokeWidth={1.5} />
          </span>
        )}
        {closed && (
          <span className="absolute top-2 left-2 max-w-[calc(100%-56px)] rounded-lg bg-[#16150f]/80 px-2.5 py-1 text-xs font-medium text-white tabular-nums md:top-3 md:left-3">
            {opening(branch.availability)}
          </span>
        )}
        {item.logo_url && (
          <Coin
            kitchen={item}
            className="absolute bottom-2 left-2 size-12 border-[3px] border-white md:bottom-3 md:left-3 md:size-14"
          />
        )}
        <SaveButton
          slug={item.slug}
          name={item.name}
          className="absolute top-2 right-2 size-9 md:top-3 md:right-3"
        />
      </div>
      <div className="flex flex-col gap-0.5 p-3 md:p-4">
        <h3 className="text-[15px] leading-snug md:text-base">{item.name}</h3>
        <p className="truncate text-[13px] text-muted-foreground">
          {[
            ...(quote?.eligible ? [`${quote.estimated_minutes} min`] : []),
            ...item.cuisines.map((cuisine) => cuisine.name),
          ].join(" · ")}
        </p>
        {branch && (
          <p
            className={cn(
              "text-[13px] tabular-nums",
              quote?.eligible && !quote.fee_minor
                ? "text-[var(--positive)]"
                : "text-muted-foreground",
            )}
          >
            {quote ? deliveryText(quote) : opening(branch.availability)}
          </p>
        )}
      </div>
    </article>
  );
}

/** The well-known brands: the restaurants that have a logo. */
export function Brands({ kitchens, open }: { kitchens: KitchenCard[]; open: Open }) {
  return (
    <div className="scroll-row -mx-5 gap-3 px-5 md:gap-4 lg:-mx-8 lg:px-8">
      {kitchens
        .filter((item) => item.logo_url)
        .map((item) => (
          <button
            key={item.slug}
            onClick={() => open(item.slug)}
            className="group w-28 shrink-0 text-left transition-transform duration-150 active:scale-[0.97] md:w-36"
          >
            <span
              className={cn(
                "grid h-24 place-items-center rounded-[16px] border border-border p-3.5 transition-colors duration-150 group-hover:border-foreground/20 md:h-[120px]",
                logoBack(item.slug),
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.logo_url!} alt="" className="h-16 max-w-full object-contain md:h-[88px]" />
            </span>
            <span className="mt-2 block truncate text-sm font-semibold tracking-[-0.01em]">
              {item.name}
            </span>
            {item.best_branch && (
              <span className="block truncate text-xs leading-5 text-muted-foreground tabular-nums">
                {item.best_branch.delivery_quote?.eligible
                  ? `${item.best_branch.delivery_quote.estimated_minutes} min`
                  : opening(item.best_branch.availability)}
              </span>
            )}
          </button>
        ))}
    </div>
  );
}

const dishOf = (item: MenuDish, menu: BranchMenu, from: Dish["from"]): Dish => ({
  item,
  from,
  groups: item.modifier_group_ids.flatMap((id) =>
    menu.modifier_groups.filter((group) => group.id === id),
  ),
});

const priceText = (item: MenuDish) => {
  const lowest = Math.min(...item.variants.map((variant) => variant.price_minor));
  return item.variants.length > 1 ? `From ${kwacha(lowest)}` : kwacha(lowest);
};

/** A dish from each of the first few places, without those that don’t deliver here. */
export function QuickPicks({ kitchens }: { kitchens: KitchenCard[] }) {
  const [picks, setPicks] = useState<Dish[]>([]);
  const key = kitchens
    .filter((item) => item.best_branch && item.best_branch.delivery_quote?.eligible !== false)
    .sort((a, b) => Number(b.accepting) - Number(a.accepting))
    .slice(0, 4)
    .map((item) => `${item.slug}/${item.best_branch!.id}/${item.name}`)
    .join("|");
  useEffect(() => {
    if (!key) return;
    let current = true;
    void Promise.all(
      key.split("|").map(async (source): Promise<Dish | null> => {
        const [slug, branchId, name] = source.split("/");
        try {
          const { data: menu } = await api<BranchMenu>(
            "GET",
            `catalog/restaurants/${slug}/branches/${branchId}/menu`,
          );
          const item = menu.categories
            .flatMap((category) => category.items)
            .find((dish) => dish.image && dish.orderable_now);
          return item ? dishOf(item, menu, { slug, name, branchId: Number(branchId) }) : null;
        } catch {
          // These are extras on the page: one that can't be read is left out.
          return null;
        }
      }),
    ).then((dishes) => {
      if (current) setPicks(dishes.filter((dish) => dish !== null));
    });
    return () => {
      current = false;
    };
  }, [key]);
  if (!picks.length) return null;
  return (
    <section>
      <h2 className="mb-3 flex min-h-9 items-center text-lg lg:text-xl">Quick picks</h2>
      <div className="scroll-row -mx-5 gap-3 px-5 md:gap-4 lg:-mx-8 lg:px-8">
        {picks.map((dish) => {
          const kitchen = kitchens.find((item) => item.slug === dish.from.slug);
          return kitchen && <PickCard key={dish.item.id} dish={dish} kitchen={kitchen} />;
        })}
      </div>
    </section>
  );
}

/** A dish on a plate half off the card's edge, and where it's from along the bottom. */
function PickCard({ dish, kitchen }: { dish: Dish; kitchen: KitchenCard }) {
  const { lines, setDish } = useCommerce();
  const quote = kitchen.best_branch?.delivery_quote;
  const inCart = lines
    .filter((line) => line.name === dish.item.name && line.from.branchId === dish.from.branchId)
    .reduce((sum, line) => sum + line.quantity, 0);
  return (
    <button
      onClick={() => setDish(dish)}
      aria-label={`Add ${dish.item.name}, ${priceText(dish.item)}, from ${kitchen.name}`}
      className="relative flex h-[236px] w-[280px] shrink-0 flex-col items-start overflow-hidden rounded-[26px] border border-border bg-card p-3.5 text-left transition duration-200 hover:border-foreground/20 active:scale-[0.98] lg:w-[304px]"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={dish.item.image!.url}
        alt=""
        className="absolute top-[58px] -right-9 size-[150px] rounded-full border-[5px] border-card object-cover shadow-[0_8px_18px_rgba(0,0,0,0.18)]"
      />
      <span className="flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
        <span className="flex h-7 items-center gap-1.5 rounded-full bg-foreground px-2.5 font-semibold text-background">
          <Clock3 className="size-3.5" />
          {quote?.eligible ? `${quote.estimated_minutes} min` : "Open now"}
        </span>
        {quote?.eligible && (
          <span
            className={cn("flex items-center gap-1", !quote.fee_minor && "text-[var(--positive)]")}
          >
            <Bike className="size-4" strokeWidth={1.75} />
            {quote.fee_minor ? kwacha(quote.fee_minor) : "Free delivery"}
          </span>
        )}
      </span>
      <span className="mt-3 line-clamp-2 w-[150px] text-lg leading-[1.2] tracking-[-0.02em]">
        {dish.item.name.split(" ").map((word, i) => (
          <span key={i} className={i % 2 ? "text-muted-foreground" : "font-bold"}>
            {word}{" "}
          </span>
        ))}
      </span>
      <span className="mt-auto text-[22px] leading-none font-semibold tracking-[-0.02em] tabular-nums">
        <span className="text-xs tracking-normal text-brand-ink">
          {dish.item.variants.length > 1 ? "From MWK " : "MWK "}
        </span>
        {priceText(dish.item).split("MWK ")[1]}
      </span>
      <span className="relative mt-3 flex h-[54px] w-full items-center gap-2 rounded-full border border-border bg-muted/55 p-1 pl-1.5 backdrop-blur-[14px]">
        <Coin kitchen={kitchen} className="size-10 text-xs" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[11px] leading-4 text-[#5e5d55]">From</span>
          <span className="truncate text-sm leading-5 font-semibold tracking-[-0.01em]">
            {kitchen.name}
          </span>
        </span>
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand font-semibold text-black tabular-nums">
          {inCart || <ShoppingCart className="size-5" strokeWidth={1.9} />}
        </span>
      </span>
    </button>
  );
}

const grid = "grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4";

/** Search with filters, as a list or on a simple map. */
export function Explore({ open }: { open: Open }) {
  const commerce = useCommerce();
  const cuisines = useApi<Cuisine[]>("catalog/cuisines");
  const [cuisine, setCuisine] = useState("");
  const [filter, setFilter] = useState("");
  const [onMap, setOnMap] = useState(false);
  const [query, setQuery] = useState(commerce.search.trim());
  useEffect(() => {
    // Waits for a pause in typing before asking the API.
    const timer = window.setTimeout(() => setQuery(commerce.search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [commerce.search]);
  const kitchens = useKitchens(
    `${query && `&q=${encodeURIComponent(query)}`}${cuisine && `&cuisine=${cuisine}`}`,
  );
  return (
    <>
      <label className="mb-4 flex h-[58px] max-w-2xl items-center gap-3 rounded-full border border-border bg-card px-6 focus-within:border-foreground/40">
        <Search className="size-5 shrink-0 text-muted-foreground" strokeWidth={1.75} />
        <input
          value={commerce.search}
          onChange={(event) => commerce.setSearch(event.target.value)}
          autoFocus
          aria-label="Search restaurants"
          placeholder="Search restaurants"
          className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground"
        />
      </label>
      <div className="mb-6">
        <FilterChips filter={filter} choose={setFilter}>
          <button className={chip(onMap)} aria-pressed={onMap} onClick={() => setOnMap(!onMap)}>
            <MapPin className="size-4" /> Map
          </button>
          <select
            aria-label="Filter cuisine"
            value={cuisine}
            onChange={(event) => setCuisine(event.target.value)}
            className={chip(Boolean(cuisine))}
          >
            <option value="">All cuisines</option>
            {cuisines.data?.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
        </FilterChips>
      </div>
      <Loaded from={kitchens}>
        {(all) => {
          const shown = openFirst(all).filter((item) => fits(item, filter));
          return shown.length ? (
            <>
              {onMap && <KitchenMap kitchens={shown} open={open} />}
              <div className={grid}>
                {shown.map((item) => (
                  <RestaurantCard key={item.slug} item={item} open={open} />
                ))}
              </div>
            </>
          ) : (
            <div className="empty-state">
              <Search size={30} />
              <h2>No restaurants found</h2>
              <p>Try another cuisine or clear your filters.</p>
              <button
                onClick={() => {
                  commerce.setSearch("");
                  setFilter("");
                  setCuisine("");
                }}
              >
                Clear search
              </button>
            </div>
          );
        }}
      </Loaded>
    </>
  );
}

/** Places each branch by its real position, without streets. */
function KitchenMap({ kitchens, open }: { kitchens: KitchenCard[]; open: Open }) {
  const spots = kitchens.flatMap((item) =>
    item.best_branch?.latitude && item.best_branch.longitude
      ? [{ item, lat: Number(item.best_branch.latitude), lng: Number(item.best_branch.longitude) }]
      : [],
  );
  const place = (value: number, all: number[]) => {
    const low = Math.min(...all);
    const span = Math.max(...all) - low;
    return span ? (value - low) / span : 0.5;
  };
  const lats = spots.map((spot) => spot.lat);
  const lngs = spots.map((spot) => spot.lng);
  return (
    <div className="discovery-map live-map">
      {spots.map(({ item, lat, lng }) => (
        <button
          key={item.slug}
          aria-label={`View ${item.name}`}
          style={{ left: `${2 + place(lng, lngs) * 80}%`, top: `${76 - place(lat, lats) * 72}%` }}
          onClick={() => open(item.slug)}
        >
          <Store size={15} />
          <span>{item.name}</span>
        </button>
      ))}
      <p>Branch positions, north at the top. Streets aren’t shown.</p>
    </div>
  );
}

export function Saved({ open, explore }: { open: Open; explore: () => void }) {
  const { saved } = useCommerce();
  const kitchens = useKitchens();
  if (!saved.length)
    return (
      <div className="empty-state">
        <Heart size={36} />
        <h2>Keep your favourites close</h2>
        <p>Tap the heart on a restaurant to keep it here, in this browser.</p>
        <button onClick={explore}>Discover restaurants</button>
      </div>
    );
  return (
    <Loaded from={kitchens}>
      {(all) => (
        <div className={grid}>
          {all
            .filter((item) => saved.includes(item.slug))
            .map((item) => (
              <RestaurantCard key={item.slug} item={item} open={open} />
            ))}
        </div>
      )}
    </Loaded>
  );
}

export function RestaurantPage({ slug, back }: { slug: string; back: () => void }) {
  const kitchen = useApi<KitchenDetail>(`catalog/restaurants/${encodeURIComponent(slug)}`);
  return (
    <main className="subpage">
      {kitchen.error?.status === 404 ? (
        <div className="empty-state">
          <Store size={30} />
          <h2>This restaurant isn’t available</h2>
          <p>It may have closed or changed its name.</p>
          <button onClick={back}>Find another</button>
        </div>
      ) : (
        <Loaded from={kitchen} waiting={<div className="skeleton h-[360px]" />}>
          {(data) => <KitchenMenu kitchen={data} back={back} />}
        </Loaded>
      )}
    </main>
  );
}

function KitchenMenu({ kitchen, back }: { kitchen: KitchenDetail; back: () => void }) {
  const commerce = useCommerce();
  const here = commerce.address;
  const [branchId, setBranchId] = useState<number | null>(null);
  const [category, setCategory] = useState<number | null>(null);
  const distance = (branch: KitchenDetail["branches"][number]) =>
    here && branch.latitude && branch.longitude
      ? Math.hypot(Number(branch.latitude) - here.lat, Number(branch.longitude) - here.lng)
      : Infinity;
  const nearest = [...kitchen.branches].sort((a, b) => (here ? distance(a) - distance(b) : 0))[0];
  const branch = kitchen.branches.find((item) => item.id === branchId) ?? nearest;
  const path = branch ? `catalog/restaurants/${kitchen.slug}/branches/${branch.id}` : null;
  const quote = useApi<Quote>(
    path && commerce.near ? `${path}/delivery-quote?${commerce.near}` : null,
  );
  const menu = useApi<BranchMenu>(path && `${path}/menu`);
  const minimum = quote.data?.minimum_order_minor;
  return (
    <>
      <section className="flex flex-col items-center text-center">
        <div className="relative h-[220px] w-full overflow-hidden rounded-[28px] bg-muted md:h-[340px]">
          {kitchen.cover_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={kitchen.cover_url} alt="" className="size-full object-cover" />
          )}
          <button
            onClick={back}
            aria-label="Back to restaurants"
            className="absolute top-4 left-4 grid size-11 place-items-center rounded-full bg-black/45 text-white backdrop-blur-sm transition duration-150 hover:bg-black/60 active:scale-[0.92]"
          >
            <ArrowLeft className="size-5" />
          </button>
          <SaveButton
            slug={kitchen.slug}
            name={kitchen.name}
            className="absolute top-4 right-4 size-11"
          />
        </div>
        <Coin
          kitchen={kitchen}
          className="relative -mt-14 size-28 border-[6px] border-background text-2xl shadow-[0_8px_18px_rgba(0,0,0,0.12)]"
        />
        <h1 className="mt-3 text-[28px] leading-tight tracking-[-0.035em]! md:text-4xl">
          {kitchen.name}
        </h1>
        <p className="mt-1 text-[15px] text-muted-foreground">
          {kitchen.cuisines.map((cuisine) => cuisine.name).join(" · ")}
        </p>
        {kitchen.description && (
          <p className="mt-3 max-w-xl text-[15px] leading-6 text-[#5e5d55]">{kitchen.description}</p>
        )}
        {branch && (
          <>
            <div className="mt-5 flex flex-wrap justify-center gap-y-2 divide-x divide-input text-sm font-medium tabular-nums *:flex *:items-center *:gap-2 *:px-3 md:*:px-4">
              <span>
                <Bike className="size-[18px] text-muted-foreground" strokeWidth={1.75} />
                {quote.data?.eligible && quote.data.fee_minor
                  ? kwacha(quote.data.fee_minor)
                  : deliveryText(quote.data ?? null)}
              </span>
              {quote.data?.eligible && (
                <span>
                  <Clock3 className="size-[18px] text-muted-foreground" strokeWidth={1.75} />
                  {quote.data.estimated_minutes} min
                </span>
              )}
              {typeof quote.data?.distance_m === "number" && (
                <span>
                  <MapPin className="size-[18px] text-muted-foreground" strokeWidth={1.75} />
                  {kilometres(quote.data.distance_m)}
                </span>
              )}
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-3 text-sm text-muted-foreground">
              <label className="flex items-center gap-2">
                Branch
                <select
                  value={branch.id}
                  onChange={(event) => {
                    setBranchId(Number(event.target.value));
                    setCategory(null);
                  }}
                  className="h-11 rounded-full border border-input bg-card px-4 text-sm font-medium text-foreground"
                >
                  {kitchen.branches.map((item) => (
                    <option key={item.id} value={item.id}>
                      {[item.name, item.city !== item.name && item.city].filter(Boolean).join(", ")}
                    </option>
                  ))}
                </select>
              </label>
              <span>{opening(branch.availability)}</span>
              {minimum ? <span>Minimum {kwacha(minimum)}</span> : null}
            </div>
          </>
        )}
      </section>
      {quote.error && <Failed error={quote.error} retry={quote.reload} />}
      {branch ? (
        <Loaded from={menu}>
          {(data) => {
            const filled = data.categories.filter((item) => item.items.length);
            const shown = filled.filter((item) => category === null || item.id === category);
            if (!filled.length)
              return (
                <p className="live-empty text-center">There’s nothing on this branch’s menu yet.</p>
              );
            return (
              <>
                <div className="sticky top-[72px] z-10 -mx-5 my-6 bg-background/70 py-3 backdrop-blur-[18px] lg:-mx-8">
                  <div className="scroll-row gap-2 px-5 lg:px-8">
                    <button
                      className={chip(category === null)}
                      aria-pressed={category === null}
                      onClick={() => setCategory(null)}
                    >
                      Full menu
                    </button>
                    {filled.map((item) => (
                      <button
                        className={chip(category === item.id)}
                        aria-pressed={category === item.id}
                        onClick={() => setCategory(item.id)}
                        key={item.id}
                      >
                        {item.name}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-10">
                  {shown.map((group) => (
                    <section key={group.id}>
                      <h2 className="text-lg lg:text-xl">{group.name}</h2>
                      {!group.in_window && (
                        <p className="text-sm text-muted-foreground">
                          Not served at this time of day.
                        </p>
                      )}
                      <div className="grid md:grid-cols-2 md:gap-x-12">
                        {group.items.map((item) => (
                          <DishRow
                            key={item.id}
                            item={item}
                            add={() =>
                              commerce.setDish(
                                dishOf(item, data, {
                                  slug: kitchen.slug,
                                  name: kitchen.name,
                                  branchId: branch.id,
                                }),
                              )
                            }
                          />
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              </>
            );
          }}
        </Loaded>
      ) : (
        <p className="live-empty text-center">
          This restaurant has no branches open to customers yet.
        </p>
      )}
    </>
  );
}

function DishRow({ item, add }: { item: MenuDish; add: () => void }) {
  return (
    <article className="flex items-center gap-4 border-b border-border py-5">
      <div className="min-w-0 flex-1">
        <h3 className="text-base">{item.name}</h3>
        {item.description && (
          <p className="mt-0.5 line-clamp-2 text-sm leading-[1.45] text-[#5e5d55]">
            {item.description}
          </p>
        )}
        <p className="mt-1.5 text-[15px] font-medium tabular-nums">
          {item.available ? priceText(item) : "Sold out"}
        </p>
      </div>
      <div className={cn("relative shrink-0", item.image ? "size-[104px]" : "size-11")}>
        {item.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.image.url}
            alt=""
            loading="lazy"
            className={cn(
              "size-full rounded-[18px] object-cover",
              !item.orderable_now && "opacity-60 grayscale",
            )}
          />
        )}
        <button
          aria-label={`Add ${item.name}`}
          disabled={!item.orderable_now}
          onClick={add}
          className="absolute right-1.5 bottom-1.5 grid size-10 place-items-center rounded-full bg-brand text-black transition duration-150 hover:bg-[var(--action-hover)] active:scale-[0.92] disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground"
        >
          <Plus className="size-5" />
        </button>
      </div>
    </article>
  );
}
