"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Bike, Check, ChevronDown, LocateFixed, MapPin, Plus } from "lucide-react";
import {
  nameOf,
  placeOf,
  suggest,
  whereAmI,
  type Fix,
  type PlaceName,
  type Point,
  type Suggestion,
} from "@/lib/maps";
import type { KitchenCard } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useCommerce } from "../Commerce";
import { placeText, type Address, type AddressDraft } from "../places";
import { Dialog } from "../Dialog";
import { ActionButton, ApiForm, Field, kilometres, useApi, useToast } from "./kit";
import { useSession } from "./Session";
import { PinMap } from "./Map";

/** The areas restaurants have branches in, each at the position of one of them. */
function usePlaces() {
  const kitchens = useApi<KitchenCard[]>("catalog/restaurants?per_page=100", true);
  const places = new Map<string, Point>();
  for (const { best_branch: branch } of kitchens.data ?? []) {
    if (!branch?.latitude || !branch.longitude) continue;
    const name = [...new Set([branch.name, branch.city])].filter(Boolean).join(", ");
    if (!places.has(name))
      places.set(name, { lat: Number(branch.latitude), lng: Number(branch.longitude) });
  }
  return [...places].sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }));
}

/** Picks an area with restaurants in it, for when the map can't be shown. */
function AreaSelect({ label, pick }: { label: string; pick: (point: Point, name: PlaceName) => void }) {
  const places = usePlaces();
  const [chosen, setChosen] = useState<string | null>(null);
  return (
    <div className="grid gap-2">
      <Label id="area-label">{label}</Label>
      <Select
        value={chosen}
        onValueChange={(name) => {
          const point = places.find(([one]) => one === name)?.[1];
          setChosen(name);
          const [area, city = area] = name?.split(", ") ?? [];
          if (point && area) pick(point, { street: "", area, city });
        }}
      >
        <SelectTrigger
          aria-labelledby="area-label"
          className="w-full rounded-[14px] border-transparent bg-muted text-[15px] font-normal data-[size=default]:h-[50px]"
        >
          <SelectValue placeholder="Choose an area" />
        </SelectTrigger>
        <SelectContent>
          {places.map(([name]) => (
            <SelectItem key={name} value={name}>
              {name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/** Finds a place by name. */
function PlaceSearch({ pick }: { pick: (point: Point, name: Partial<PlaceName>) => void }) {
  const toast = useToast();
  const [text, setText] = useState("");
  const [found, setFound] = useState<Suggestion[]>([]);
  const session = useRef<google.maps.places.AutocompleteSessionToken>(undefined);
  useEffect(() => {
    let current = true;
    // Waits for a pause in typing before asking Google, which charges for it.
    const timer = window.setTimeout(async () => {
      if (text.trim().length < 3 || !window.google?.maps?.places) return setFound([]);
      session.current ??= new google.maps.places.AutocompleteSessionToken();
      const places = await suggest(text.trim(), session.current).catch(() => []);
      if (current) setFound(places);
    }, 300);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [text]);
  const choose = async (place: Suggestion) => {
    const point = await placeOf(place.id, session.current!);
    session.current = undefined;
    setText("");
    setFound([]);
    // In Malawi a numbered area is searched for by name, and is not a street.
    if (point) pick(point, /^Area \d+/.test(place.name) ? { area: place.name } : { street: place.name });
    else toast("That place couldn’t be found. Move the map instead.");
  };
  return (
    <div>
      <Label>
        Find your street or area
        <Input
          type="search"
          value={text}
          autoComplete="off"
          placeholder="Area 47, Lilongwe"
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            if (found[0]) choose(found[0]);
          }}
        />
      </Label>
      {found.length > 0 && (
        <ul aria-label="Places found" className="mt-2 overflow-hidden rounded-[14px] border border-border">
          {found.map((place) => (
            <li key={place.id} className="border-b border-border last:border-0">
              <button
                type="button"
                onClick={() => choose(place)}
                className="flex min-h-11 w-full flex-col justify-center px-4 py-2 text-left hover:bg-muted"
              >
                <span className="text-sm font-medium">{place.name}</span>
                {place.detail && <span className="text-xs text-muted-foreground">{place.detail}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Picks a position: a search, the map, or where this device is. */
function PointPicker({
  point,
  pick,
}: {
  point: Point | null;
  /** Given what is known of the name too when a place was chosen by it, and null to choose again. */
  pick: (point: Point | null, name?: Partial<PlaceName>) => void;
}) {
  const toast = useToast();
  const [finding, setFinding] = useState(false);
  const [mapless, setMapless] = useState(false);
  const [near, setNear] = useState<Fix | null>(null);
  const choose = (next: Point, name?: Partial<PlaceName>) => {
    setNear(null);
    pick(next, name);
  };
  const locate = async () => {
    setFinding(true);
    const fix = await whereAmI();
    setFinding(false);
    if (!fix) return toast("Your location isn’t available. Choose a place instead.");
    if (fix.accuracy <= 100) return choose(fix.at);
    // Too rough to send a rider to, so the customer has to point to the door.
    setNear(fix);
    pick(null);
  };
  return (
    <>
      {mapless ? <AreaSelect label="Area" pick={choose} /> : <PlaceSearch pick={choose} />}
      <PinMap point={point} near={near} pick={choose} unavailable={() => setMapless(true)} />
      {near && (
        <p className="rounded-[14px] bg-muted px-4 py-3 text-sm" role="status">
          This device only knows roughly where you are, to within{" "}
          {near.accuracy < 1000 ? `${Math.ceil(near.accuracy / 50) * 50} m` : kilometres(near.accuracy)}.{" "}
          {mapless
            ? "Choose your area instead."
            : "Search for your street, or move the map until the pin is on your door."}
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        {!mapless && "Move the map until the pin is on your door. "}
        Restaurants and delivery fees are worked out from here.
      </p>
      <Button variant="outline" size="action" onClick={locate} disabled={finding}>
        <LocateFixed size={15} /> {finding ? "Finding you" : "Use my current location"}
      </Button>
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
        aria-label={address ? `Delivering to ${placeText(address)}. Change` : "Add a delivery address"}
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
            <span className="truncate">{address ? placeText(address) : "Add an address"}</span>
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
  const { places } = useCommerce();
  const { user } = useSession();
  const { addresses, address: current } = places;
  /** The address being changed, or none for a new one. */
  const [editing, setEditing] = useState<{ address?: Address } | null>(null);
  if (editing || !addresses.length) {
    const address = editing?.address;
    return (
      <AddressForm
        key={address?.id}
        address={address}
        save={async (draft) => {
          await places.save(draft, address?.id);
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
        {addresses.map((item) => (
          <div className="live-row" key={item.id}>
            <div>
              <h3>{item.label}</h3>
              <p>{[placeText(item), item.landmark && `near ${item.landmark}`].filter(Boolean).join(", ")}</p>
              {item.instructions && <p>{item.instructions}</p>}
            </div>
            <div className="live-actions">
              {item === current ? (
                <span className="status-label good">
                  <Check size={12} /> Delivering here
                </span>
              ) : (
                <Button variant="outline" size="action"
                  onClick={() => {
                    places.choose(item);
                    chosen?.();
                  }}
                >
                  <MapPin size={14} /> Deliver here
                </Button>
              )}
              <Button variant="outline" size="action" onClick={() => setEditing({ address: item })}>
                Edit
              </Button>
              <ActionButton run={() => places.remove(item)} done={`${item.label} removed`}>
                Remove
              </ActionButton>
              {user &&
                (item.isDefault ? (
                  <span className="status-label">Default</span>
                ) : (
                  <ActionButton
                    variant="link"
                    run={() => places.makeDefault(item)}
                    done={`${item.label} is your default address`}
                  >
                    Make default
                  </ActionButton>
                ))}
            </div>
          </div>
        ))}
      </section>
      <Button variant="outline" size="action" onClick={() => setEditing({})}>
        <Plus size={15} /> Add an address
      </Button>
    </div>
  );
}

function AddressForm({
  address,
  save,
  cancel,
}: {
  address?: Address;
  save: (address: AddressDraft) => Promise<void>;
  cancel?: () => void;
}) {
  const [point, setPoint] = useState<Point | null>(address ?? null);
  const [missing, setMissing] = useState(false);
  const { user } = useSession();
  const [names, setNames] = useState<PlaceName>({
    street: address?.address ?? "",
    area: address?.area ?? "",
    city: address?.city ?? "",
  });
  /** Once the customer writes a name, moving the pin no longer changes it. */
  const typed = useRef<Record<keyof PlaceName, boolean>>({
    street: Boolean(address),
    area: false,
    city: false,
  });
  const fill = (found: Partial<PlaceName>) =>
    setNames((now) => ({
      street: typed.current.street ? now.street : (found.street ?? now.street),
      area: typed.current.area ? now.area : (found.area ?? now.area),
      city: typed.current.city ? now.city : (found.city ?? now.city),
    }));
  const write = (name: keyof PlaceName) => (event: React.ChangeEvent<HTMLInputElement>) => {
    const { value } = event.target;
    typed.current[name] = value !== "";
    setNames((now) => ({ ...now, [name]: value }));
  };
  const turn = useRef(0);
  const choose = async (next: Point | null, name: Partial<PlaceName> = {}) => {
    setPoint(next);
    setMissing(false);
    const mine = ++turn.current;
    fill(next ? name : { street: "", area: "", city: "" });
    if (!next || !window.google?.maps?.Geocoder) return;
    const found = await nameOf(next);
    if (mine === turn.current) fill({ ...found, ...name });
  };
  return (
    <ApiForm
      submit="Save address"
      send={async (values) => {
        if (!point) return setMissing(true);
        await save({
          label: values.text("label"),
          address: values.text("address_line"),
          area: values.text("area"),
          city: values.text("city"),
          landmark: values.text("landmark"),
          instructions: values.text("delivery_instructions"),
          lat: point.lat,
          lng: point.lng,
        });
      }}
    >
      <Field label="Name" name="label" defaultValue={address?.label} placeholder="Home" maxLength={40} />
      <PointPicker point={point} pick={choose} />
      <Field
        label="Street and house"
        name="address_line"
        value={names.street}
        onChange={write("street")}
        maxLength={200}
      />
      <div className="form-two">
        <Field label="Area" name="area" value={names.area} onChange={write("area")} maxLength={80} />
        <Field label="City" name="city" value={names.city} onChange={write("city")} maxLength={80} />
      </div>
      <Field label="Landmark" name="landmark" optional defaultValue={address?.landmark} placeholder="Opposite the clinic" maxLength={200} />
      <Field label="Note for the rider" name="delivery_instructions" optional defaultValue={address?.instructions} placeholder="Green gate, call when outside" maxLength={200} />
      {missing && (
        <p className="form-error" role="alert">
          Choose where to deliver: search, move the map or use your current location.
        </p>
      )}
      {!user && <p>Kept in this browser until you sign in, then saved to your account.</p>}
      {cancel && (
        <Button variant="link" size="action" className="w-full" onClick={cancel}>
          Cancel
        </Button>
      )}
    </ApiForm>
  );
}
