/**
 * Google Maps in the browser. The key comes from NEXT_PUBLIC_GOOGLE_MAPS_KEY
 * in .env.local. Anyone can read it in the page, so the one used on a public
 * site must be limited to that site's address in Google Cloud.
 */
const KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY;

export type Point = { lat: number; lng: number };

/** Sent to the window when Google turns the key down, which it says only after loading. */
export const MAPS_REFUSED = "duma:maps-refused";

type MapsWindow = Window & {
  gm_authFailure?: () => void;
  dumaMapsReady?: () => void;
  /** Kept on the page: a module forgets when it is hot-reloaded, and Google allows one load a page. */
  dumaMaps?: Promise<void>;
};

/** Loads Google Maps once, when a map is first shown. */
export function loadMaps() {
  if (!KEY) return Promise.reject(new Error("NEXT_PUBLIC_GOOGLE_MAPS_KEY is not set."));
  const page = window as MapsWindow;
  page.dumaMaps ??= new Promise<void>((resolve, reject) => {
    page.dumaMapsReady = resolve;
    page.gm_authFailure = () => page.dispatchEvent(new Event(MAPS_REFUSED));
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?${new URLSearchParams({
      key: KEY,
      v: "quarterly",
      libraries: "places",
      language: "en",
      region: "MW",
      loading: "async",
      callback: "dumaMapsReady",
    })}`;
    script.async = true;
    script.onerror = () => {
      // Lets the next map try again, such as once the connection is back.
      page.dumaMaps = undefined;
      script.remove();
      reject(new Error("Google Maps could not be loaded."));
    };
    document.head.append(script);
  });
  return page.dumaMaps;
}

/** A position and how many metres it may be off by. */
export type Fix = { at: Point; accuracy: number };

/**
 * Where this device is. The first answer is often a rough one, so this keeps
 * listening for up to eight more seconds and gives the best. Computers have no
 * GPS and guess from Wi-Fi or the internet provider, which can be kilometres
 * off: always check the accuracy. Null when the browser can't or may not say.
 */
export const whereAmI = () =>
  new Promise<Fix | null>((resolve) => {
    let best: Fix | null = null;
    let timer: number | undefined;
    const finish = () => {
      navigator.geolocation.clearWatch(watch);
      window.clearTimeout(timer);
      resolve(best);
    };
    const watch = navigator.geolocation.watchPosition(
      ({ coords }) => {
        if (!best || coords.accuracy < best.accuracy)
          best = { at: { lat: coords.latitude, lng: coords.longitude }, accuracy: coords.accuracy };
        if (best.accuracy <= 25) finish();
        // Counted from the first answer, so the permission question takes none of it.
        else timer ??= window.setTimeout(finish, 8000);
      },
      (error) => {
        // A passing failure while a better answer is on its way isn't the end.
        if (!best || error.code === error.PERMISSION_DENIED) finish();
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 },
    );
  });

/** Metres between two points close to each other. */
const metres = (a: Point, b: Point) =>
  Math.hypot(a.lat - b.lat, (a.lng - b.lng) * Math.cos((a.lat * Math.PI) / 180)) * 111320;

/** The names of a point. Each is empty when Google doesn't know it. */
export type PlaceName = { street: string; area: string; city: string };

export async function nameOf(point: Point): Promise<PlaceName> {
  const { results } = await new google.maps.Geocoder()
    .geocode({ location: point })
    .catch(() => ({ results: [] as google.maps.GeocoderResult[] }));
  // Google also lists places hundreds of metres away, so each kind has a limit.
  const find = (within: number, ...types: string[]) => {
    for (const result of results) {
      if (metres(result.geometry.location.toJSON(), point) > within) continue;
      const part = result.address_components.find(
        (one) => one.long_name !== "Unnamed Road" && one.types.some((type) => types.includes(type)),
      );
      if (part) return part.long_name;
    }
  };
  const city = find(Infinity, "locality") ?? "";
  return {
    street: find(200, "route") ?? "",
    area: find(1500, "neighborhood", "sublocality") ?? city,
    city,
  };
}

export type Suggestion = { id: string; name: string; detail: string };

/** Finds places in Malawi from half-typed text. One session covers the typing and the pick. */
export async function suggest(
  input: string,
  sessionToken: google.maps.places.AutocompleteSessionToken,
): Promise<Suggestion[]> {
  const { predictions } = await new google.maps.places.AutocompleteService().getPlacePredictions({
    input,
    sessionToken,
    componentRestrictions: { country: "mw" },
  });
  return predictions.map((one) => ({
    id: one.place_id,
    name: one.structured_formatting.main_text,
    detail: (one.structured_formatting.secondary_text ?? "").replace(/(, )?Malawi$/, ""),
  }));
}

/** Where a suggestion is, or null if Google can't say. */
export const placeOf = (
  placeId: string,
  sessionToken: google.maps.places.AutocompleteSessionToken,
) =>
  new Promise<Point | null>((resolve) =>
    new google.maps.places.PlacesService(document.createElement("div")).getDetails(
      { placeId, sessionToken, fields: ["geometry"] },
      (place) => resolve(place?.geometry?.location?.toJSON() ?? null),
    ),
  );
