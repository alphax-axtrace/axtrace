/* ======================================================================
   src/components/portal/agents/support/sections/SupportCollapsibleSection.tsx
   ====================================================================== */

"use client";

import { useState } from "react";

type Props = {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  badge?: string | number | null;
};

export default function SupportCollapsibleSection({
  title,
  children,
  defaultOpen = true,
  badge,
}: Props) {
  const [open, setOpen] =
    useState(defaultOpen);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white">
      <button
        type="button"
        onClick={() =>
          setOpen((current) => !current)
        }
        className="flex w-full items-center justify-between px-4 py-3 text-left"
      >
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-slate-900">
            {title}
          </span>

          {badge !== undefined &&
          badge !== null ? (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
              {badge}
            </span>
          ) : null}
        </div>

        <span className="text-sm text-slate-400">
          {open ? "−" : "+"}
        </span>
      </button>

      {open ? (
        <div className="border-t border-slate-100 px-4 py-3">
          {children}
        </div>
      ) : null}
    </section>
  );
}