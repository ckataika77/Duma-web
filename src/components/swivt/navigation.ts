"use client";

import { useEffect, useState } from "react";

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
function readRoute() {
  const parts = window.location.hash.replace(/^#\/?/, "").split("/");
  const workspace = workspaces.includes(parts[0]) ? parts[0] : "customer";
  let section = "";
  try {
    section = decodeURIComponent(parts[2] || "");
  } catch {
    /* Invalid links fall back to the overview. */
  }
  return { workspace, page: customerPages.includes(parts[1]) ? parts[1] : "home", section };
}
export function useDemoRoute() {
  // Start from the default route so server and first client render match,
  // then sync with the URL hash after hydration.
  const [route, setRoute] = useState({ workspace: "customer", page: "home", section: "" });
  useEffect(() => {
    setRoute(readRoute());
    const update = () => {
      setRoute(readRoute());
      window.scrollTo({ top: 0, behavior: "auto" });
    };
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  return {
    ...route,
    navigate(workspace: string, page = "home", section = "") {
      const hash = `#/${workspace}/${page}${section ? `/${encodeURIComponent(section)}` : ""}`;
      if (window.location.hash !== hash) window.location.hash = hash;
    },
  };
}
