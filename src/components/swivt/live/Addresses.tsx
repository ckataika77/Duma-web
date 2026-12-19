"use client";

import { useState } from "react";
import { Bike, Check, ChevronDown, LocateFixed, MapPin, Plus } from "lucide-react";
import type { KitchenCard } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useCommerce, type Address } from "../Commerce";
import { Dialog } from "../Dialog";
import { ApiForm, Field, useApi, useToast } from "./kit";

export type Point = { lat: number; lng: number };

/** The areas restaurants have branches in, each at the position of one of them. */
function usePlaces() {
  const kitchens = useApi<KitchenCard[]>("catalog/restaurants?per_page=100");
  const places = new Map<string, Point>();
  for (const { best_branch: branch } of kitchens.data ?? []) {
    if (!branch?.latitude || !branch.longitude) continue;
    const name = [...new Set([branch.name, branch.city])].filter(Boolean).join(", ");
    if (!places.has(name))
      places.set(name, { lat: Number(branch.latitude), lng: Number(branch.longitude) });
  }
  return [...places].sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }));
}

/** Picks a position: an area with restaurants in it, or where this device is. */
export function PointPicker({
  label,
  hint,
  pick,
}: {
  label: string;
  hint: string;
  pick: (point: Point) => void;
}) {
  const places = usePlaces();
  const toast = useToast();
  const [chosen, setChosen] = useState("");
  const [finding, setFinding] = useState(false);
  const locate = () => {
    setFinding(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setFinding(false);
        setChosen("here");
        pick({ lat: coords.latitude, lng: coords.longitude });
      },
      () => {
        setFinding(false);
        toast("Your location isn’t available. Choose an area instead.");
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };
  return (
    <>
      <label>
        {label}
        <select
          value={chosen}
          onChange={(event) => {
            const point = places.find(([name]) => name === event.target.value)?.[1];
            setChosen(event.target.value);
            if (point) pick(point);
          }}
        >
          <option value="" disabled>
            Choose an area
          </option>
          {chosen === "here" && <option value="here">Your current location</option>}
          {places.map(([name]) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <small>{hint}</small>
      </label>
      <button type="button" className="outline-action" onClick={locate} disabled={finding}>
        <LocateFixed size={15} /> {finding ? "Finding you" : "Use my current location"}
      </button>
    </>
  );
}

/** Where food goes: a scooter coin and the address, which opens the address book. */
export function DeliverTo({ className }: { className?: string }) {
  const { address } = useCommerce();
  const [choosing, setChoosing] = useState(false);
  return (
    <>
      <button
        onClick={() => setChoosing(true)}
        aria-label={address ? `Delivering to ${address.address}. Change` : "Add a delivery address"}
        className={cn(
          "flex max-w-full min-w-0 items-center gap-2.5 rounded-full text-left transition-transform duration-150 active:scale-[0.97]",
          className,
        )}
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-full border border-border bg-card">
          <Bike className="size-5" strokeWidth={1.75} />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="text-xs leading-4 text-muted-foreground">Deliver to</span>
          <span className="flex items-center gap-1 text-sm leading-5 font-semibold tracking-[-0.01em]">
            <span className="truncate">{address?.address ?? "Add an address"}</span>
            <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
          </span>
        </span>
      </button>
      {choosing && (
        <Dialog title="Where should we deliver?" close={() => setChoosing(false)}>
          <AddressBook chosen={() => setChoosing(false)} />
        </Dialog>
      )}
    </>
  );
}

/** Delivery addresses: choose, add, edit and remove. */
export function AddressBook({ chosen }: { chosen?: () => void }) {
  const { addresses, address: current, setAddresses } = useCommerce();
  const [editing, setEditing] = useState<number | null>(null);
  if (editing !== null || !addresses.length) {
    const index = editing ?? 0;
    return (
      <AddressForm
        key={index}
        address={addresses[index]}
        save={(address) => {
          const list = [...addresses];
          list[index] = address;
          setAddresses(list, index);
          setEditing(null);
          chosen?.();
        }}
        cancel={addresses.length ? () => setEditing(null) : undefined}
      />
    );
  }
  return (
    <div className="ops-stack">
      <section className="ops-panel">
        {addresses.map((item, i) => (
          <div className="live-row" key={i}>
            <div>
              <h3>{item.label}</h3>
              <p>{item.address}</p>
            </div>
            <div className="live-actions">
              {item === current ? (
                <span className="status-label good">
                  <Check size={12} /> Delivering here
                </span>
              ) : (
                <button
                  className="outline-action"
                  onClick={() => {
                    setAddresses(addresses, i);
                    chosen?.();
                  }}
                >
                  <MapPin size={14} /> Deliver here
                </button>
              )}
              <button className="outline-action" onClick={() => setEditing(i)}>
                Edit
              </button>
              <button
                className="outline-action"
                onClick={() => {
                  const list = addresses.filter((one) => one !== item);
                  setAddresses(list, Math.max(0, list.indexOf(current!)));
                }}
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </section>
      <button className="outline-action" onClick={() => setEditing(addresses.length)}>
        <Plus size={15} /> Add an address
      </button>
    </div>
  );
}

function AddressForm({
  address,
  save,
  cancel,
}: {
  address?: Address;
  save: (address: Address) => void;
  cancel?: () => void;
}) {
  const [point, setPoint] = useState<Point | null>(address ?? null);
  const [missing, setMissing] = useState(false);
  return (
    <ApiForm
      submit="Save address"
      send={async (values) => {
        if (!point) return setMissing(true);
        save({
          label: values.text("label"),
          address: values.text("address"),
          lat: point.lat,
          lng: point.lng,
        });
      }}
    >
      <Field label="Name" name="label" defaultValue={address?.label} placeholder="Home" maxLength={40} />
      <Field label="Street and house" name="address" defaultValue={address?.address} maxLength={200} />
      <PointPicker
        label={address ? "Move it to another area" : "Area"}
        hint="Restaurants and delivery fees are worked out from here."
        pick={(next) => {
          setPoint(next);
          setMissing(false);
        }}
      />
      {missing && (
        <p className="form-error" role="alert">
          Choose an area or use your current location.
        </p>
      )}
      <p>Addresses are kept in this browser only, until accounts can store them.</p>
      {cancel && (
        <button type="button" className="text-action" onClick={cancel}>
          Cancel
        </button>
      )}
    </ApiForm>
  );
}
