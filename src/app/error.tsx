"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

/** Shown instead of a blank page when the app itself breaks. */
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="text-muted-foreground">
        Orders you already placed aren’t affected. You’ll find them under Orders.
      </p>
      <Button size="pill" onClick={retry}>
        Try again
      </Button>
    </main>
  );
}
