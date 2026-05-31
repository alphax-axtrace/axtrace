/* ======================================================================
   src/components/shared/ui/AxDrawer.tsx
   ====================================================================== */

"use client";

import type { ReactNode } from "react";

type Props = {
  open: boolean;
  title?: string;
  subtitle?: string;
  children: ReactNode;
  onClose: () => void;
  closeLabel?: string;
};

export default function AxDrawer({
  open,
  title,
  subtitle,
  children,
  onClose,
  closeLabel = "Close",
}: Props) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50">
<button
  type="button"
  aria-label={closeLabel}
  className="absolute inset-0 bg-black/40"
  onClick={onClose}
/>

      <div
        className="
          absolute inset-0
          overflow-y-auto
          bg-white

          sm:inset-y-0
          sm:left-auto
          sm:right-0
          sm:w-[92vw]
          sm:max-w-3xl
          sm:rounded-l-2xl
          sm:border-l
          sm:border-slate-200
        "
      >
        {(title || subtitle) && (
          <div className="sticky top-0 z-10 border-b border-slate-200 bg-white px-4 py-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                {title ? (
                  <div className="text-sm font-bold text-slate-900">
                    {title}
                  </div>
                ) : null}

                {subtitle ? (
                  <div className="truncate text-xs text-slate-500">
                    {subtitle}
                  </div>
                ) : null}
              </div>

<button
  type="button"
  onClick={onClose}
  className="rounded-lg border border-slate-300 px-3 py-1 text-sm font-semibold"
>
  {closeLabel}
</button>
            </div>
          </div>
        )}

        <div className="p-4 pb-[calc(2rem+env(safe-area-inset-bottom))]">
          {children}
        </div>
      </div>
    </div>
  );
}