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
      <DialogContent className="swivt-dialog max-h-[calc(100svh-2rem)] gap-5 overflow-y-auto rounded-2xl p-6 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg font-medium">{title}</DialogTitle>
        </DialogHeader>
        {children}
      </DialogContent>
    </UIDialog>
  );
}
