"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";

const workspaces = ["customer", "restaurant", "admin", "institution", "rider", "catering"];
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
  "tracking",
];

function parseRoute(hash: string) {
  const parts = hash.replace(/^#\/?/, "").split("/");
  const workspace = workspaces.includes(parts[0]) ? parts[0] : "customer";
  let section = "";
  try {
    section = decodeURIComponent(parts[2] || "");
  } catch {
    /* Invalid links fall back to the overview. */
  }
  return { workspace, page: customerPages.includes(parts[1]) ? parts[1] : "home", section };
}

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

export function useDemoRoute() {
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
    navigate(workspace: string, page = "home", section = "") {
      const next = `#/${workspace}/${page}${section ? `/${encodeURIComponent(section)}` : ""}`;
      if (window.location.hash !== next) window.location.hash = next;
    },
  };
}
