/* ======================================================================
   src/components/shared/ui/AxCollapsibleSection.tsx
   ====================================================================== */

"use client";

import { useState } from "react";
import type { ReactNode } from "react";

type Props = {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
  badge?: string | number | null;
  headerRight?: ReactNode;

  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export default function AxCollapsibleSection({
  title,
  children,
  defaultOpen = true,
  badge,
  headerRight,
  open,
  onOpenChange,
}: Props) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);

  const resolvedOpen = open ?? internalOpen;

  function handleToggle() {
    const nextOpen = !resolvedOpen;

    if (open === undefined) {
      setInternalOpen(nextOpen);
    }

    onOpenChange?.(nextOpen);
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white">
      <button
        type="button"
        onClick={handleToggle}
        className="flex w-full items-center justify-between px-4 py-3 text-left"
      >
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-slate-900">{title}</span>

          {badge !== undefined && badge !== null ? (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
              {badge}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-3">
          {headerRight}

          <span className="text-sm text-slate-400">
            {resolvedOpen ? "−" : "+"}
          </span>
        </div>
      </button>

      {resolvedOpen ? (
        <div className="border-t border-slate-100 px-4 py-3">{children}</div>
      ) : null}
    </section>
  );
}
