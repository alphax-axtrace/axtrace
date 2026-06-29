/* ======================================================================
   src/components/shared/ui/AxModal.tsx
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
  maxWidthClassName?: string;
  size?: "default" | "fullscreen";
};

export default function AxModal({
  open,
  title,
  subtitle,
  children,
  onClose,
  closeLabel = "Close",
  maxWidthClassName = "max-w-6xl",
  size = "default",
}: Props) {
  if (!open) {
    return null;
  }

  const shellClassName =
    size === "fullscreen"
      ? "absolute inset-0 flex items-stretch justify-stretch p-0"
      : "absolute inset-0 flex items-center justify-center p-3 sm:p-6";

  const panelClassName =
    size === "fullscreen"
      ? "relative flex h-full w-full flex-col overflow-hidden bg-white"
      : [
          "relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-3xl bg-white shadow-2xl",
          maxWidthClassName,
        ].join(" ");

  const bodyClassName =
    size === "fullscreen"
      ? "min-h-0 flex-1 overflow-y-auto p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:p-5"
      : "min-h-0 flex-1 overflow-y-auto p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:p-5";

  return (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        aria-label={closeLabel}
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
      />

      <div className={shellClassName}>
        <div role="dialog" aria-modal="true" className={panelClassName}>
          {(title || subtitle) && (
            <div className="shrink-0 border-b border-slate-200 bg-white px-4 py-3 sm:px-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  {title ? (
                    <div className="text-sm font-bold text-slate-900">
                      {title}
                    </div>
                  ) : null}

                  {subtitle ? (
                    <div className="mt-1 truncate text-xs text-slate-500">
                      {subtitle}
                    </div>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-slate-300 px-3 py-1 text-sm font-semibold hover:bg-slate-50"
                >
                  {closeLabel}
                </button>
              </div>
            </div>
          )}

          <div className={bodyClassName}>{children}</div>
        </div>
      </div>
    </div>
  );
}
