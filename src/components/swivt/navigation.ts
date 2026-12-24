"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";

const customerPages = [
  "home",
  "explore",
  "orders",
  "offers",
  "saved",
  "profile",
  "restaurant",
  "cart",
  "checkout",
];

function parseRoute(hash: string) {
  const [area, page, name] = hash.replace(/^#\/?/, "").split("/");
  // Links to the dashboards that used to be here open the home page.
  if (area !== "customer" || !customerPages.includes(page)) return { page: "home", section: "" };
  let section = "";
  try {
    section = decodeURIComponent(name || "");
  } catch {
    /* Invalid links open the page without a section. */
  }
  return { page, section };
}

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

export function useRoute() {
  // The server renders the default route; the client reads the hash after hydration.
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    () => "",
  );
  const route = useMemo(() => parseRoute(hash), [hash]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [hash]);
  return {
    ...route,
    navigate(page: string, section = "") {
      const next = `#/customer/${page}${section ? `/${encodeURIComponent(section)}` : ""}`;
      if (window.location.hash !== next) window.location.hash = next;
    },
  };
}
