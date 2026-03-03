/* =========================================================
   src/components/portal/InteractionModeSwitch.tsx
   ---------------------------------------------------------
   CHANGELOG (2026-03-03 11:xx +08:00)
   - ✅ Standardised canonical mode across app:
       • Canonical internal mode: "conversation" | "operational"
       • Canonical URL param: mode=conversation
       • Backward compatible: still accepts "conversational"
   - ✅ localStorage now stores canonical values only
   - ✅ URL override still supported
   - ✅ Hydration-safe via useSyncExternalStore
   - ✅ Keeps legacy ui=classic/workspace in sync
   - No any; strict types preserved
   ========================================================= */

"use client";

import React, {
  useCallback,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronsUpDown } from "lucide-react";

/* =========================================================
   Canonical Mode
   ========================================================= */

export type InteractionMode = "conversation" | "operational";

const LS_KEY = "ax_mode";

/* =========================================================
   Query helpers
   ========================================================= */

function normalizeMode(raw: string | null): InteractionMode | null {
  const m = (raw || "").toLowerCase().trim();

  if (m === "operational") return "operational";

  // ✅ accept legacy spelling
  if (m === "conversation" || m === "conversational")
    return "conversation";

  return null;
}

function getModeFromQuery(sp: URLSearchParams): InteractionMode | null {
  return normalizeMode(sp.get("mode"));
}

function setQueryMode(sp: URLSearchParams, mode: InteractionMode) {
  const next = new URLSearchParams(sp.toString());

  // ✅ always write canonical
  next.set("mode", mode);

  // keep legacy param in sync
  next.set("ui", mode === "operational" ? "workspace" : "classic");

  return next;
}

/* =========================================================
   localStorage store (hydration-safe)
   ========================================================= */

type Listener = () => void;

function safeRead(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeWrite(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {}
}

function parseSavedMode(raw: string | null): InteractionMode {
  return normalizeMode(raw) ?? "operational";
}

const modeStore = (() => {
  const listeners = new Set<Listener>();

  const emit = () => {
    for (const l of listeners) l();
  };

  const subscribe = (listener: Listener) => {
    listeners.add(listener);

    const onStorage = (e: StorageEvent) => {
      if (e.storageArea !== window.localStorage) return;
      if (e.key !== LS_KEY) return;
      emit();
    };

    window.addEventListener("storage", onStorage);

    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  };

  const getSnapshot = () => parseSavedMode(safeRead(LS_KEY));

  // ✅ server snapshot must match default to avoid hydration mismatch
  const getServerSnapshot = (): InteractionMode => "operational";

  const set = (m: InteractionMode) => {
    safeWrite(LS_KEY, m); // always canonical
    emit();
  };

  return { subscribe, getSnapshot, getServerSnapshot, set };
})();

/* =========================================================
   Component
   ========================================================= */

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

  const urlMode = useMemo(() => {
    const sp = new URLSearchParams(searchParams?.toString() || "");
    return getModeFromQuery(sp);
  }, [searchParams]);

  const savedMode = useSyncExternalStore(
    modeStore.subscribe,
    modeStore.getSnapshot,
    modeStore.getServerSnapshot
  );

  // ✅ URL overrides saved mode
  const mode: InteractionMode = urlMode ?? savedMode;

  const [open, setOpen] = useState(false);

  const applyMode = useCallback(
    (nextMode: InteractionMode) => {
      setOpen(false);

      // persist canonical
      modeStore.set(nextMode);

      const next = setQueryMode(
        new URLSearchParams(searchParams?.toString() || ""),
        nextMode
      );

      router.push(`${pathname}?${next.toString()}`);
    },
    [router, pathname, searchParams]
  );

  const label =
    mode === "operational" ? "Operational" : "Conversational";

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
              onClick={() => applyMode("conversation")}
              className={[
                "rounded-full px-3 py-1.5 text-sm transition",
                mode === "conversation"
                  ? "bg-neutral-900 text-white shadow"
                  : "text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800/60",
              ].join(" ")}
              aria-pressed={mode === "conversation"}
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

      {/* Mobile dropdown */}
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
                onClick={() => applyMode("conversation")}
                className={[
                  "w-full text-left px-3 py-3 text-sm",
                  mode === "conversation"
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