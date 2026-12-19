"use client";

import type { ReactNode } from "react";
import { Dialog as UIDialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  return (
    <UIDialog open onOpenChange={(open) => !open && close()}>
      <DialogContent className="swivt-dialog max-h-[calc(100svh-2rem)] grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-lg">
        <DialogHeader className="px-6 pt-6 pb-4">
          <DialogTitle className="text-lg font-medium">{title}</DialogTitle>
        </DialogHeader>
        {/* Only this part scrolls, so the title and close button stay put. */}
        <div className="overflow-y-auto overscroll-contain px-6 pt-1 pb-6">{children}</div>
      </DialogContent>
    </UIDialog>
  );
}
