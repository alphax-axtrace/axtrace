/* =========================================================
   src/components/portal/InteractionModeSwitch.tsx
   ✅ Fix: remove flicker by deterministic initial state (URL -> LS -> default)
   ✅ Fix: no mount-time router.replace (no double navigation)
   ✅ Keeps URL + ui param in sync on user action
   ========================================================= */

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronsUpDown } from "lucide-react";

export type InteractionMode = "conversational" | "operational";

const LS_KEY = "ax_mode";

function getModeFromQuery(sp: URLSearchParams): InteractionMode | null {
  const m = (sp.get("mode") || "").toLowerCase();
  if (m === "operational" || m === "conversational") return m;
  return null;
}

function setQueryMode(sp: URLSearchParams, mode: InteractionMode) {
  const next = new URLSearchParams(sp.toString());
  next.set("mode", mode);

  // Keep legacy param in sync (safe)
  next.set("ui", mode === "operational" ? "workspace" : "classic");

  return next;
}

function readSavedMode(): InteractionMode | null {
  try {
    const saved = (localStorage.getItem(LS_KEY) || "").toLowerCase();
    if (saved === "operational" || saved === "conversational") return saved;
  } catch {}
  return null;
}

export default function InteractionModeSwitch({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const modeFromUrl = useMemo(() => {
    if (!searchParams) return null;
    return getModeFromQuery(new URLSearchParams(searchParams.toString()));
  }, [searchParams]);

  // ✅ Deterministic initial mode BEFORE first paint:
  // URL -> localStorage -> default
  const [mode, setMode] = useState<InteractionMode>(() => {
    if (typeof window === "undefined") return "operational";
    return modeFromUrl ?? readSavedMode() ?? "operational";
  });

  const [open, setOpen] = useState(false);

  // ✅ Keep local state in sync if URL changes (e.g. back/forward, shared link)
  useEffect(() => {
    if (!modeFromUrl) return;
    if (modeFromUrl === mode) return;
    setMode(modeFromUrl);
    try {
      localStorage.setItem(LS_KEY, modeFromUrl);
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modeFromUrl]);

  const applyMode = (nextMode: InteractionMode) => {
    setMode(nextMode);
    setOpen(false);

    try {
      localStorage.setItem(LS_KEY, nextMode);
    } catch {}

    const next = setQueryMode(
      new URLSearchParams(searchParams?.toString() || ""),
      nextMode
    );

    router.push(`${pathname}?${next.toString()}`);
  };

  const label = mode === "operational" ? "Operational" : "Conversational";

  return (
    <div className={["flex items-center gap-2", className ?? ""].join(" ")}>
      {!compact && (
        <div className="hidden sm:flex flex-col leading-tight">
          <div className="text-[11px] uppercase tracking-wide text-neutral-500">
            Interaction Mode
          </div>
          <div className="text-[12px] text-neutral-700 dark:text-neutral-200">
            {mode === "operational"
              ? "Structured execution + governance"
              : "Guided dialogue for insights"}
          </div>
        </div>
      )}

      {/* Desktop segmented pill */}
      <div className="hidden sm:flex items-center">
        <div className="relative rounded-full border border-neutral-200/70 dark:border-neutral-700/70 bg-white/70 dark:bg-neutral-900/60 backdrop-blur px-1 py-1 shadow-sm">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => applyMode("conversational")}
              className={[
                "rounded-full px-3 py-1.5 text-sm transition",
                mode === "conversational"
                  ? "bg-neutral-900 text-white shadow"
                  : "text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800/60",
              ].join(" ")}
              aria-pressed={mode === "conversational"}
            >
              Conversational
            </button>

            <button
              type="button"
              onClick={() => applyMode("operational")}
              className={[
                "rounded-full px-3 py-1.5 text-sm transition",
                mode === "operational"
                  ? "bg-blue-600 text-white shadow shadow-blue-600/20"
                  : "text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800/60",
              ].join(" ")}
              aria-pressed={mode === "operational"}
            >
              Operational
            </button>
          </div>
        </div>
      </div>

      {/* Mobile dropdown button */}
      <div className="sm:hidden relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-2 rounded-full border border-neutral-200 dark:border-neutral-700 bg-white/80 dark:bg-neutral-900/70 backdrop-blur px-3 py-2 text-sm shadow-sm"
          aria-expanded={open}
        >
          <span className="text-neutral-500">Mode</span>
          <span className="font-medium text-neutral-900 dark:text-white">
            {label}
          </span>
          <ChevronsUpDown className="h-4 w-4 text-neutral-500" />
        </button>

        {open && (
          <>
            <button
              type="button"
              className="fixed inset-0 z-40"
              onClick={() => setOpen(false)}
              aria-label="Close mode menu"
            />
            <div className="absolute right-0 mt-2 z-50 w-56 rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-lg overflow-hidden">
              <div className="px-3 py-2 text-[11px] uppercase tracking-wide text-neutral-500">
                Interaction Mode
              </div>

              <button
                type="button"
                onClick={() => applyMode("conversational")}
                className={[
                  "w-full text-left px-3 py-3 text-sm",
                  mode === "conversational"
                    ? "bg-neutral-100 dark:bg-neutral-800/60"
                    : "hover:bg-neutral-50 dark:hover:bg-neutral-800/40",
                ].join(" ")}
              >
                <div className="font-medium text-neutral-900 dark:text-white">
                  Conversational
                </div>
                <div className="text-xs text-neutral-500">
                  Guided dialogue for insights
                </div>
              </button>

              <button
                type="button"
                onClick={() => applyMode("operational")}
                className={[
                  "w-full text-left px-3 py-3 text-sm",
                  mode === "operational"
                    ? "bg-blue-50 dark:bg-blue-500/10"
                    : "hover:bg-neutral-50 dark:hover:bg-neutral-800/40",
                ].join(" ")}
              >
                <div className="font-medium text-neutral-900 dark:text-white">
                  Operational
                </div>
                <div className="text-xs text-neutral-500">
                  Structured execution + governance
                </div>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}