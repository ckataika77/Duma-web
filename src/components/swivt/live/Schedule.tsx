"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import { ApiError } from "@/lib/api";
import type { Channel } from "@/lib/types";
import { useCommerce } from "../Commerce";
import { Dialog } from "../Dialog";
import { clock, Loaded, moment, useApi } from "./kit";

/** The most days ahead the API takes an order. */
const AHEAD = 7;
const pill =
  "h-11 shrink-0 rounded-full border border-input bg-transparent px-4 text-sm font-medium tabular-nums hover:border-foreground/30 hover:bg-transparent aria-pressed:border-transparent aria-pressed:bg-brand aria-pressed:text-black";

/** A day in Malawi, as the API names it. */
const dayOf = (time: number | string) =>
  new Date(time).toLocaleDateString("en-CA", { timeZone: "Africa/Blantyre" });
const dayText = (day: string, i: number) =>
  i === 0 ? "Today" : i === 1 ? "Tomorrow" : moment(`${day}T10:00:00Z`).split(", ")[0];
/** A chosen time, e.g. "today, 12:30". */
export const timeLabel = (iso: string) =>
  dayOf(iso) === dayOf(Date.now()) ? `today, ${clock(iso)}` : moment(iso);

type Slots = { slots: { scheduled_for: string }[] };

/** Chooses when an order is for, from the times the branch can make. */
export function TimeDialog({
  branch,
  channel,
  value,
  choose,
  close,
}: {
  /** The branch's path in the catalogue. */
  branch: string;
  channel: Channel;
  value: string | null;
  choose: (time: string | null) => Promise<unknown>;
  close: () => void;
}) {
  const { near } = useCommerce();
  const [days] = useState(() =>
    Array.from({ length: AHEAD + 1 }, (_, i) => dayOf(Date.now() + i * 86_400_000)),
  );
  const [day, setDay] = useState(
    value && days.includes(dayOf(value)) ? dayOf(value) : days[0],
  );
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const slots = useApi<Slots>(
    `${branch}/order-slots?channel=${channel}&date=${day}${channel === "delivery" && near ? `&${near}` : ""}`,
  );
  const pick = async (time: string | null) => {
    setBusy(true);
    setProblem("");
    try {
      await choose(time);
      close();
    } catch (error) {
      setProblem(error instanceof ApiError ? error.message : "Something went wrong. Try again.");
      setBusy(false);
    }
  };
  return (
    <Dialog title="When do you want it?" close={close}>
      <div className="grid gap-5">
        <Button
          variant={value ? "outline" : "default"}
          size="pill"
          disabled={busy}
          onClick={() => pick(null)}
        >
          As soon as possible
        </Button>
        <div
          role="group"
          aria-label="Day"
          className="-mx-6 flex gap-2 overflow-x-auto px-6 [scrollbar-width:none]"
        >
          {days.map((one, i) => (
            <Toggle key={one} className={pill} pressed={one === day} onPressedChange={() => setDay(one)}>
              {dayText(one, i)}
            </Toggle>
          ))}
        </div>
        <Loaded from={slots}>
          {({ slots: times }) =>
            times.length ? (
              <div role="group" aria-label="Time" className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {times.map(({ scheduled_for: time }) => (
                  <Toggle
                    key={time}
                    className={pill}
                    pressed={time === value}
                    disabled={busy}
                    onPressedChange={() => pick(time)}
                  >
                    {clock(time)}
                  </Toggle>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No times left on this day. Try another.
              </p>
            )
          }
        </Loaded>
        {problem && (
          <p className="form-error" role="alert">
            {problem}
          </p>
        )}
      </div>
    </Dialog>
  );
}
