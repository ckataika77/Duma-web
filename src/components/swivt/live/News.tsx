"use client";

import { useEffect, useMemo, useState } from "react";
import { Bell, CheckCheck, ReceiptText, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { Order, OrderStatus, OrderSummary } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useStored } from "../stored";
import { failed, headline, over } from "./orderText";
import { timeLabel } from "./Schedule";
import { useSession } from "./Session";

/* The API keeps no notifications. They are made from what it says happened to an order, by the
   same rule as the phone app's (`AppStore.notifications`), so both show the same ones. Which were
   read is kept in this browser. */

/** How many of the latest orders are looked at. */
const ORDERS = 10;
const DAY = 86_400_000;
const none: string[] = [];
/** Placing and paying are the customer's own doing. */
const quiet: OrderStatus[] = ["awaiting_payment", "pending"];

type Known = Record<string, { status: OrderStatus; events: Order["events"] }>;

/** What others did with the [latest] orders, the last thing first. */
export function useNews(latest: OrderSummary[] | undefined) {
  const { user } = useSession();
  const [known, setKnown] = useState<Known>({});
  const [read, setRead] = useStored(`duma.news.${user?.id}`, none);
  // Counts as read after a day, so a new browser doesn't start with a pile of them.
  const [fresh] = useState(() => Date.now() - DAY);
  const orders = useMemo(() => latest?.slice(0, ORDERS) ?? [], [latest]);

  useEffect(() => {
    // Only those that moved on since they were read.
    const behind = orders.filter((order) => known[order.reference]?.status !== order.status);
    if (!behind.length) return;
    const stop = new AbortController();
    void Promise.allSettled(
      behind.map(async ({ reference, status }) => {
        const { data } = await api<Order>("GET", `me/orders/${reference}`, undefined, stop.signal);
        return [reference, { status, events: data.events }] as const;
      }),
    ).then((answers) => {
      if (stop.signal.aborted) return;
      const got = answers.flatMap((answer) => (answer.status === "fulfilled" ? [answer.value] : []));
      // What failed is asked for again when the orders are next read.
      if (got.length) setKnown((before) => ({ ...before, ...Object.fromEntries(got) }));
    });
    return () => stop.abort();
  }, [orders, known]);

  const list = orders
    .flatMap((order) =>
      (known[order.reference]?.events ?? [])
        .filter((event) => event.actor !== "customer" && !quiet.includes(event.status))
        .map((event) => {
          const key = `${order.reference}:${event.status}`;
          return {
            key,
            order,
            status: event.status,
            at: event.occurred_at,
            read: Date.parse(event.occurred_at) < fresh || read.includes(key),
          };
        }),
    )
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));

  return {
    list,
    loading: !latest || (!list.length && orders.some((order) => !known[order.reference])),
    unread: list.filter((one) => !one.read).length,
    markRead: (keys: string[]) =>
      // Only what can still show is worth keeping.
      setRead([...new Set([...read.filter((key) => list.some((one) => one.key === key)), ...keys])]),
  };
}

export function News({
  news,
  open,
}: {
  news: ReturnType<typeof useNews>;
  open: (reference: string) => void;
}) {
  if (!news.list.length)
    return news.loading ? (
      <div className="page-loading" role="status">
        <span />
        <p>Loading</p>
      </div>
    ) : (
      <div className="empty-state">
        <Bell />
        <h2>Nothing yet</h2>
        <p>Updates on your orders will show up here</p>
      </div>
    );
  return (
    <>
      {news.unread > 0 && (
        <Button
          variant="outline"
          size="action"
          className="mb-4"
          onClick={() => news.markRead(news.list.map((one) => one.key))}
        >
          Mark all read
        </Button>
      )}
      <div className="ops-panel">
        {news.list.map(({ key, order, status, at, read }) => {
          const Icon = failed(status) ? XCircle : over({ ...order, status }) ? CheckCheck : ReceiptText;
          return (
            <button
              key={`${key}:${at}`}
              className="live-row"
              onClick={() => {
                news.markRead([key]);
                open(order.reference);
              }}
            >
              <span className="flex min-w-0 items-center gap-4">
                <Icon size={20} strokeWidth={1.75} className="shrink-0" aria-hidden />
                <span className="min-w-0">
                  <h3 className={cn(read && "font-normal!")}>{headline(order, status)}</h3>
                  <p>
                    Order {order.display_code} from {order.restaurant.name}
                  </p>
                </span>
              </span>
              <span className="live-actions text-[13px] text-muted-foreground tabular-nums">
                {timeLabel(at)}
                {!read && (
                  <span className="size-2 rounded-full bg-brand" role="img" aria-label="Unread" />
                )}
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}
