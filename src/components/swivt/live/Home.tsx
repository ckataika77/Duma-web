"use client";

import { useState, useSyncExternalStore } from "react";
import { ChevronRight, Search, UtensilsCrossed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { KitchenCard } from "@/lib/types";
import { useCommerce } from "../Commerce";
import { DeliverTo } from "./Addresses";
import { kwacha, Loaded } from "./kit";
import { useSession } from "./Session";
import {
  Brands,
  FilterChips,
  fits,
  openFirst,
  QuickPicks,
  RestaurantCard,
  useKitchens,
} from "./Storefront";

const greeting = () => {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
};
const never = () => () => {};

export function CustomerHome({
  openRestaurant,
  explore,
}: {
  openRestaurant: (slug: string) => void;
  explore: () => void;
}) {
  const [cuisine, setCuisine] = useState("");
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  const commerce = useCommerce();
  const session = useSession();
  const kitchens = useKitchens();
  // The page is built ahead of time, so the hour is only known in the browser.
  const hello = useSyncExternalStore(never, greeting, () => "Hello");
  const name = session.user?.name.split(" ")[0];
  return (
    <main className="mx-auto flex max-w-[1320px] flex-col gap-10 px-5 pt-4 pb-32 md:pb-20 lg:px-8 lg:pt-8">
      <section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-14">
        <div className="flex flex-col">
          <div className="mb-6 lg:hidden">
            <DeliverTo />
          </div>
          <p className="text-base text-muted-foreground lg:text-lg">
            {name ? (
              <>
                {hello}, <span className="font-medium text-foreground">{name}</span>
              </>
            ) : (
              hello
            )}
          </p>
          <h1 className="relative mt-1 w-fit text-[clamp(1.35rem,6.4vw,2.75rem)] leading-[1.12] tracking-[-0.04em]! whitespace-nowrap lg:text-[clamp(2rem,3.25vw,2.75rem)]">
            What’s <span className="text-[#8d8c83]">Your Craving</span> Today?
            <Spark />
          </h1>
          <form
            role="search"
            className="mt-6 flex h-16 items-center gap-3 rounded-full border border-border bg-card py-1.5 pr-1.5 pl-6 focus-within:border-foreground/40"
            onSubmit={(event) => {
              event.preventDefault();
              commerce.setSearch(query);
              explore();
            }}
          >
            <Search className="size-5 shrink-0 text-muted-foreground" strokeWidth={1.75} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search restaurants"
              aria-label="Search restaurants"
              className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground"
            />
            <Button type="submit" className="h-[50px] px-6 text-[15px] font-semibold">
              Find food
            </Button>
          </form>
        </div>
        {kitchens.data ? (
          <Banner kitchens={kitchens.data} explore={explore} />
        ) : (
          !kitchens.error && <div className="skeleton h-[240px]" />
        )}
      </section>

      <Loaded from={kitchens} waiting={<HomeSkeleton />}>
        {(all) => {
          const shown = openFirst(all).filter(
            (item) =>
              (!cuisine || item.cuisines.some((one) => one.name === cuisine)) && fits(item, filter),
          );
          return (
            <>
              <section>
                <SectionHead title="Category" more={explore} />
                <Categories kitchens={all} chosen={cuisine} choose={setCuisine} />
              </section>
              {!cuisine && (
                <>
                  <section>
                    <SectionHead title={commerce.address ? "Big brands near you" : "Big brands"} />
                    <Brands kitchens={all} open={openRestaurant} />
                  </section>
                  <QuickPicks kitchens={all} />
                </>
              )}
              <section>
                <SectionHead title={cuisine || "All restaurants"} count={shown.length} />
                <FilterChips filter={filter} choose={setFilter} />
                <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
                  {shown.map((item) => (
                    <RestaurantCard key={item.slug} item={item} open={openRestaurant} />
                  ))}
                </div>
                {!shown.length && (
                  <div className="empty-state">
                    <Search strokeWidth={1.75} />
                    <h2>No restaurants here yet</h2>
                    <p>Try another category or clear the filters.</p>
                    <button
                      onClick={() => {
                        setCuisine("");
                        setFilter("");
                      }}
                    >
                      Show all
                    </button>
                  </div>
                )}
              </section>
            </>
          );
        }}
      </Loaded>
    </main>
  );
}

/** Three short strokes off the end of the headline, as in the app. */
function Spark() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 20 20"
      className="absolute -top-2 left-full ml-0.5 size-[0.45em] text-brand max-sm:ml-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
    >
      <path d="M3 10 5 2M7 13l7-7M9 17l9-2" />
    </svg>
  );
}

export function SectionHead({
  title,
  count,
  more,
}: {
  title: string;
  count?: number;
  more?: () => void;
}) {
  return (
    <div className="mb-3 flex min-h-9 items-center gap-2.5">
      <h2 className="text-lg lg:text-xl">{title}</h2>
      {count !== undefined && (
        <span className="text-sm text-muted-foreground tabular-nums">{count}</span>
      )}
      {more && (
        <button
          onClick={more}
          className="ml-auto flex h-9 items-center gap-1 text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground"
        >
          See all <ChevronRight className="size-4" />
        </button>
      )}
    </div>
  );
}

/** The orange card beside the headline. Every figure on it is from the catalogue. */
function Banner({ kitchens, explore }: { kitchens: KitchenCard[]; explore: () => void }) {
  const open = kitchens.filter((item) => item.best_branch?.availability.open_now).length;
  const quotes = kitchens.flatMap((item) => item.best_branch?.delivery_quote ?? []);
  const fees = quotes.flatMap((quote) => (quote.eligible ? (quote.fee_minor ?? 0) : []));
  const lowest = Math.min(...fees);
  return (
    <div className="relative flex min-h-[220px] items-center rounded-[26px] bg-brand p-6 text-black lg:min-h-[280px] lg:p-9">
      <div className="relative z-10 flex max-w-[58%] flex-col items-start">
        <span className="rounded-lg bg-black px-3 py-1.5 text-[13px] font-medium text-white tabular-nums">
          {open ? `${open} open now` : `${kitchens.length} restaurants`}
        </span>
        <p className="mt-3 text-2xl leading-tight font-semibold tracking-[-0.03em] lg:text-[32px]">
          Hot food, to your door
        </p>
        <p className="mt-1 text-sm lg:text-[15px]">
          {!quotes.length
            ? "Add your address to see delivery fees"
            : !fees.length
              ? "Nobody delivers to your address yet"
              : lowest
                ? `Delivery from ${kwacha(lowest)}`
                : "Free delivery near you"}
        </p>
        <button
          onClick={explore}
          className="mt-4 h-11 rounded-full bg-white px-6 text-sm font-semibold transition-transform duration-150 hover:bg-[#fff8ee] active:scale-[0.97]"
        >
          See restaurants
        </button>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/pizza.webp"
        alt=""
        className="absolute -top-3 -right-2 w-[48%] max-w-[300px] lg:-top-6 lg:-right-5"
      />
    </div>
  );
}

/** Cuisines, most common first, each with a photo from one of its restaurants. */
function Categories({
  kitchens,
  chosen,
  choose,
}: {
  kitchens: KitchenCard[];
  chosen: string;
  choose: (name: string) => void;
}) {
  const cuisines = new Map<string, { count: number; photo: string | null }>();
  const used = new Set<string>();
  for (const item of kitchens)
    for (const { name } of item.cuisines) {
      const seen = cuisines.get(name) ?? { count: 0, photo: null };
      if (!seen.photo && item.cover_url && !used.has(item.cover_url)) {
        seen.photo = item.cover_url;
        used.add(item.cover_url);
      }
      cuisines.set(name, { ...seen, count: seen.count + 1 });
    }
  const all = [...cuisines].sort(([, a], [, b]) => b.count - a.count);
  const pills: [string, string | null][] = [["", null], ...all.map(([name, { photo }]) => [name, photo] as [string, string | null])];
  return (
    <div className="scroll-row -mx-5 gap-2 px-5 lg:-mx-8 lg:px-8">
      {pills.map(([name, photo]) => {
        const on = chosen === name;
        return (
          <button
            key={name}
            aria-pressed={on}
            onClick={() => choose(name)}
            className={cn(
              "flex h-[52px] shrink-0 items-center gap-2.5 rounded-full border py-1 pr-5 pl-1 text-[15px] transition duration-200 active:scale-[0.95]",
              on
                ? "border-transparent bg-brand font-semibold text-black"
                : "border-border bg-card font-medium hover:border-foreground/25",
            )}
          >
            <span
              className={cn(
                "grid size-[42px] place-items-center overflow-hidden rounded-full",
                on ? "bg-[#fff8ee] text-[#b25f00]" : "bg-muted text-muted-foreground",
              )}
            >
              {photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo} alt="" className="size-full object-cover" />
              ) : (
                <UtensilsCrossed className="size-[18px]" strokeWidth={1.75} />
              )}
            </span>
            {name || "All"}
          </button>
        );
      })}
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-10">
      <div className="flex gap-2 overflow-hidden">
        {[92, 150, 170, 140, 160].map((width) => (
          <div key={width} className="skeleton h-[52px] shrink-0 rounded-full!" style={{ width }} />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="skeleton h-[230px] md:h-[300px]" />
        ))}
      </div>
    </div>
  );
}
