"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

const changed = "duma:stored";

function subscribe(onChange: () => void) {
  window.addEventListener(changed, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(changed, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** State kept in this browser, for what the API has no place to store yet. */
export function useStored<T>(key: string, empty: T) {
  const text = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(key),
    () => null,
  );
  const value = useMemo(() => {
    try {
      return text === null ? empty : (JSON.parse(text) as T);
    } catch {
      return empty;
    }
  }, [text, empty]);
  const set = useCallback(
    (next: T) => {
      window.localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(new Event(changed));
    },
    [key],
  );
  return [value, set] as const;
}
