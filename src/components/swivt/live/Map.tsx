"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Bike, Home, MapPin } from "lucide-react";
import type { KitchenCard } from "@/lib/types";
import { loadMaps, MAPS_REFUSED, type Fix, type Point } from "@/lib/maps";
import { useCommerce } from "../Commerce";
import { Coin } from "./Coin";

/** Where a map starts while there is no address. */
const blantyre: Point = { lat: -15.7861, lng: 35.0058 };

/* Quiet, like the map in the app: streets and places stay, buses and trains go. */
const styles: google.maps.MapTypeStyle[] = [
  { stylers: [{ saturation: -40 }] },
  { featureType: "poi", elementType: "labels.icon", stylers: [{ saturation: -60 }, { lightness: 10 }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
];

/** A Google map in the box the ref is given to. */
function useGoogleMap(start: Point, zoom: number) {
  const box = useRef<HTMLDivElement>(null);
  const first = useRef({ center: start, zoom });
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let current = true;
    const fail = () => current && setFailed(true);
    window.addEventListener(MAPS_REFUSED, fail);
    loadMaps().then(() => {
      if (!current || !box.current) return;
      setMap(
        new google.maps.Map(box.current, {
          ...first.current,
          styles,
          disableDefaultUI: true,
          zoomControl: true,
          clickableIcons: false,
        }),
      );
    }, fail);
    return () => {
      current = false;
      window.removeEventListener(MAPS_REFUSED, fail);
    };
  }, []);
  return { box, map, failed };
}

/** Keeps its children centred on a point of the map. */
function Spot({ map, lat, lng, children }: Point & { map: google.maps.Map; children: ReactNode }) {
  const [holder, setHolder] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const element = document.createElement("div");
    element.className = "absolute -translate-1/2 hover:z-10 focus-within:z-10";
    google.maps.OverlayView.preventMapHitsAndGesturesFrom(element);
    const overlay = new google.maps.OverlayView();
    overlay.onAdd = () => {
      overlay.getPanes()?.overlayMouseTarget.append(element);
      setHolder(element);
    };
    overlay.draw = () => {
      const at = overlay.getProjection().fromLatLngToDivPixel(new google.maps.LatLng(lat, lng));
      if (!at) return;
      element.style.left = `${at.x}px`;
      element.style.top = `${at.y}px`;
    };
    overlay.onRemove = () => element.remove();
    overlay.setMap(map);
    return () => overlay.setMap(null);
  }, [map, lat, lng]);
  return holder && createPortal(children, holder);
}

/** The restaurants on a street map, with the delivery address. */
export function KitchenMap({
  kitchens,
  open,
}: {
  kitchens: KitchenCard[];
  open: (slug: string) => void;
}) {
  const { address } = useCommerce();
  const { box, map, failed } = useGoogleMap(address ?? blantyre, 12);
  const spots = kitchens.flatMap((item) =>
    item.best_branch?.latitude && item.best_branch.longitude
      ? [{ item, lat: Number(item.best_branch.latitude), lng: Number(item.best_branch.longitude) }]
      : [],
  );
  // Without an address the restaurants are all over Malawi, where their pins
  // would cover each other: start on Blantyre, or else the city with the most.
  const inCity = (city?: string | null) => spots.filter((one) => one.item.best_branch?.city === city);
  const home = spots.filter((one) => one.item.best_branch?.city?.trim().toLowerCase() === "blantyre");
  const busiest = spots
    .map((one) => inCity(one.item.best_branch?.city))
    .reduce((most, one) => (one.length > most.length ? one : most), []);
  const frame = JSON.stringify(
    (address ? [...spots, address] : home.length ? home : busiest).map(({ lat, lng }) => ({ lat, lng })),
  );
  useEffect(() => {
    const points: Point[] = JSON.parse(frame);
    if (!map || !points.length) return;
    const bounds = new google.maps.LatLngBounds();
    points.forEach((point) => bounds.extend(point));
    map.fitBounds(bounds, 64);
    // One place alone would otherwise be framed from a few metres up.
    const settle = google.maps.event.addListenerOnce(map, "idle", () => {
      if ((map.getZoom() ?? 0) > 16) map.setZoom(16);
    });
    return () => settle.remove();
  }, [map, frame]);
  if (failed)
    return (
      <p className="mb-6 rounded-[22px] bg-muted px-5 py-4 text-sm text-muted-foreground" role="status">
        The map can’t be shown right now. The restaurants are listed below.
      </p>
    );
  return (
    <div className="relative mb-6 h-[340px] overflow-hidden rounded-[22px] bg-muted md:h-[440px]">
      <div ref={box} className="size-full" role="region" aria-label="Map of restaurants" />
      {map &&
        spots.map(({ item, lat, lng }) => (
          <Spot key={item.slug} map={map} lat={lat} lng={lng}>
            <button
              onClick={() => open(item.slug)}
              aria-label={`View ${item.name}`}
              className="flex h-11 items-center gap-2 rounded-full border border-border bg-card p-1 pr-3.5 font-sans text-[13px] font-semibold whitespace-nowrap text-foreground shadow-[0_4px_12px_rgba(0,0,0,0.18)]"
            >
              <Coin kitchen={item} className="size-9 text-xs" />
              {item.name}
            </button>
          </Spot>
        ))}
      {map && address && (
        <Spot map={map} lat={address.lat} lng={address.lng}>
          <span
            role="img"
            aria-label="Your delivery address"
            className="grid size-10 place-items-center rounded-full border-2 border-card bg-brand text-black shadow-[0_4px_12px_rgba(0,0,0,0.25)]"
          >
            <Home className="size-[18px]" />
          </span>
        </Spot>
      )}
    </div>
  );
}

/** Where the rider is on the way to the door. Shows nothing when there is no map. */
export function RiderMap({ rider, home }: { rider: Point; home: Point }) {
  const { box, map, failed } = useGoogleMap(home, 14);
  const frame = JSON.stringify([rider, home]);
  useEffect(() => {
    if (!map) return;
    const bounds = new google.maps.LatLngBounds();
    (JSON.parse(frame) as Point[]).forEach((point) => bounds.extend(point));
    map.fitBounds(bounds, 56);
    // At the door both are on one spot, a few metres up.
    const settle = google.maps.event.addListenerOnce(map, "idle", () => {
      if ((map.getZoom() ?? 0) > 16) map.setZoom(16);
    });
    return () => settle.remove();
  }, [map, frame]);
  if (failed) return null;
  return (
    <div className="relative h-[220px] bg-muted">
      <div ref={box} className="size-full" role="region" aria-label="Map of where your rider is" />
      {map && (
        <>
          <Spot map={map} lat={home.lat} lng={home.lng}>
            <span
              role="img"
              aria-label="Your delivery address"
              className="grid size-9 place-items-center rounded-full border-2 border-card bg-foreground text-background shadow-[0_4px_12px_rgba(0,0,0,0.25)]"
            >
              <Home className="size-4" />
            </span>
          </Spot>
          <Spot map={map} lat={rider.lat} lng={rider.lng}>
            <span
              role="img"
              aria-label="Your rider"
              className="grid size-10 place-items-center rounded-full border-2 border-card bg-brand text-black shadow-[0_4px_12px_rgba(0,0,0,0.25)]"
            >
              <Bike className="size-[18px]" />
            </span>
          </Spot>
        </>
      )}
    </div>
  );
}

/** Chooses a point by moving the map under a pin that stays in the middle. */
export function PinMap({
  point,
  near,
  pick,
  unavailable,
}: {
  point: Point | null;
  /** A rough position to show the surroundings of, without choosing it. */
  near: Fix | null;
  pick: (point: Point) => void;
  unavailable: () => void;
}) {
  const { box, map, failed } = useGoogleMap(point ?? blantyre, point ? 17 : 12);
  /** The middle of the map as last known, so only a real move counts as choosing. */
  const middle = useRef<Point>(point ?? blantyre);
  const tell = useRef({ pick, unavailable });
  useEffect(() => {
    tell.current = { pick, unavailable };
  });
  useEffect(() => {
    if (failed) tell.current.unavailable();
  }, [failed]);
  useEffect(() => {
    if (!map) return;
    const moved = map.addListener("idle", () => {
      const at = map.getCenter()?.toJSON();
      if (!at || same(at, middle.current)) return;
      middle.current = at;
      tell.current.pick(at);
    });
    return () => moved.remove();
  }, [map]);
  const { lat, lng } = point ?? {};
  useEffect(() => {
    if (!map || lat === undefined || lng === undefined || same({ lat, lng }, middle.current)) return;
    middle.current = { lat, lng };
    map.setCenter({ lat, lng });
    map.setZoom(17);
  }, [map, lat, lng]);
  useEffect(() => {
    if (!map || !near) return;
    middle.current = near.at;
    map.setCenter(near.at);
    // Far enough out for the whole area it may be in to fit the map's height.
    const perPixel = (near.accuracy * 2) / 240;
    const full = 156543 * Math.cos((near.at.lat * Math.PI) / 180);
    map.setZoom(Math.max(6, Math.min(16, Math.floor(Math.log2(full / perPixel)))));
  }, [map, near]);
  if (failed) return null;
  return (
    <div className="relative h-[240px] overflow-hidden rounded-[18px] bg-muted">
      <div
        ref={box}
        className="size-full"
        role="region"
        aria-label="Map. Move it to put the pin on your door"
      />
      <MapPin
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-1/2 size-10 -translate-x-1/2 -translate-y-[92%] fill-brand text-black"
        strokeWidth={1.5}
      />
    </div>
  );
}

const same = (a: Point, b: Point) => Math.abs(a.lat - b.lat) < 1e-6 && Math.abs(a.lng - b.lng) < 1e-6;
