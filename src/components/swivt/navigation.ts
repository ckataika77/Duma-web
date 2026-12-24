"use client";

import { useEffect, useMemo } from "react";
import { usePathname } from "next/navigation";
import { customerPages } from "./pages";

function parseRoute(path: string) {
  const [page, name] = path.replace(/^\//, "").split("/");
  if (!customerPages.includes(page)) return { page: "home", section: "" };
  let section = "";
  try {
    section = decodeURIComponent(name || "");
  } catch {
    /* Invalid links open the page without a section. */
  }
  return { page, section };
}

const pathOf = (page: string, section = "") =>
  page === "home" ? "/" : `/${page}${section ? `/${encodeURIComponent(section)}` : ""}`;

/** Opens links from when addresses were `/#/customer/cart` at `/cart`. */
export function useOldLinks() {
  useEffect(() => {
    const open = () => {
      const old = window.location.hash.match(/^#\/customer(\/.*)$/);
      if (!old) return;
      const { page, section } = parseRoute(old[1]);
      window.history.replaceState(null, "", pathOf(page, section));
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);
}

export function useRoute() {
  const path = usePathname();
  const route = useMemo(() => parseRoute(path), [path]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [path]);
  return {
    ...route,
    // Next follows the address without asking the server for the page.
    /** With [replace], Back skips the page being left. */
    navigate(page: string, section = "", replace = false) {
      const next = pathOf(page, section);
      if (window.location.pathname === next) return;
      if (replace) window.history.replaceState(null, "", next);
      else window.history.pushState(null, "", next);
    },
  };
}
