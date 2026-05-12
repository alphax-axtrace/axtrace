/* =========================================================
   src/components/portal/InteractionModeSwitch.tsx

   CHANGELOG
   ---------------------------------------------------------
   2026-03-03
   - Canonical mode logic (unchanged)

   2026-03-23
   - ADD: i18n support (useI18n)
   - REPLACE: all hardcoded labels → t()
   - KEEP: zero logic change
   - KEEP: hydration-safe (useSyncExternalStore)
   - RESULT: multilingual-ready (EN / ZH)

   2026-05-11
   - ADD: supportedModes prop
   - ADD: hide mode switcher when app supports only one mode
   - ADD: safe effectiveMode fallback
   - KEEP: backward compatible default modes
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
import { useI18n } from "@/i18n/LanguageProvider";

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

  if (m === "conversation" || m === "conversational")
    return "conversation";

  return null;
}

function getModeFromQuery(sp: URLSearchParams): InteractionMode | null {
  return normalizeMode(sp.get("mode"));
}

function setQueryMode(sp: URLSearchParams, mode: InteractionMode) {
  const next = new URLSearchParams(sp.toString());

  next.set("mode", mode);
  next.set("ui", mode === "operational" ? "workspace" : "classic");

  return next;
}

/* =========================================================
   localStorage store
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
  const getServerSnapshot = (): InteractionMode => "operational";

  const set = (m: InteractionMode) => {
    safeWrite(LS_KEY, m);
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
  supportedModes = ["conversation", "operational"],
}: {
  className?: string;
  compact?: boolean;
  supportedModes?: readonly InteractionMode[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { t } = useI18n();

  const normalizedSupportedModes = useMemo<readonly InteractionMode[]>(() => {
    if (supportedModes.length === 0) {
      return ["operational"];
    }

    return supportedModes;
  }, [supportedModes]);

  const urlMode = useMemo(() => {
    const sp = new URLSearchParams(searchParams?.toString() || "");
    return getModeFromQuery(sp);
  }, [searchParams]);

  const savedMode = useSyncExternalStore(
    modeStore.subscribe,
    modeStore.getSnapshot,
    modeStore.getServerSnapshot
  );

  const rawMode: InteractionMode = urlMode ?? savedMode;

  const effectiveMode: InteractionMode = normalizedSupportedModes.includes(
    rawMode
  )
    ? rawMode
    : normalizedSupportedModes[0];

  const hasModeSwitcher = normalizedSupportedModes.length > 1;

  const [open, setOpen] = useState(false);

  const applyMode = useCallback(
    (nextMode: InteractionMode) => {
      if (!normalizedSupportedModes.includes(nextMode)) {
        return;
      }

      setOpen(false);
      modeStore.set(nextMode);

      const next = setQueryMode(
        new URLSearchParams(searchParams?.toString() || ""),
        nextMode
      );

      router.push(`${pathname}?${next.toString()}`);
    },
    [router, pathname, searchParams, normalizedSupportedModes]
  );

  const label =
    effectiveMode === "operational"
      ? t("common.operational")
      : t("common.conversational");

  if (!hasModeSwitcher) {
    return null;
  }

  return (
    <div className={["flex items-center gap-2", className ?? ""].join(" ")}>
      {!compact && (
        <div className="hidden sm:flex flex-col leading-tight">
          <div className="text-[11px] uppercase tracking-wide text-neutral-500">
            {t("common.interactionMode") ?? "Interaction Mode"}
          </div>
          <div className="text-[12px] text-neutral-700 dark:text-neutral-200">
            {effectiveMode === "operational"
              ? t("common.structuredExecution")
              : t("common.guidedDialogue")}
          </div>
        </div>
      )}

      {/* Desktop */}
      <div className="hidden sm:flex items-center">
        <div className="relative rounded-full border px-1 py-1">
          <div className="flex items-center gap-1">
            {normalizedSupportedModes.includes("conversation") && (
              <button
                type="button"
                onClick={() => applyMode("conversation")}
                className={[
                  "rounded-full px-3 py-1.5 text-sm",
                  effectiveMode === "conversation"
                    ? "bg-neutral-900 text-white"
                    : "text-neutral-700",
                ].join(" ")}
              >
                {t("common.conversational")}
              </button>
            )}

            {normalizedSupportedModes.includes("operational") && (
              <button
                type="button"
                onClick={() => applyMode("operational")}
                className={[
                  "rounded-full px-3 py-1.5 text-sm",
                  effectiveMode === "operational"
                    ? "bg-blue-600 text-white"
                    : "text-neutral-700",
                ].join(" ")}
              >
                {t("common.operational")}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile */}
      <div className="sm:hidden relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-2 px-3 py-2 text-sm"
        >
          <span>{t("common.mode") ?? "Mode"}</span>
          <span className="font-medium">{label}</span>
          <ChevronsUpDown className="h-4 w-4" />
        </button>

        {open && (
          <div className="absolute right-0 mt-2 z-50 w-56 rounded-2xl border bg-white shadow-lg">
            <div className="px-3 py-2 text-[11px] uppercase text-neutral-500">
              {t("common.interactionMode") ?? "Interaction Mode"}
            </div>

            {normalizedSupportedModes.includes("conversation") && (
              <button
                onClick={() => applyMode("conversation")}
                className="w-full text-left px-3 py-3 text-sm"
              >
                <div className="font-medium">
                  {t("common.conversational")}
                </div>
                <div className="text-xs text-neutral-500">
                  {t("common.guidedDialogue")}
                </div>
              </button>
            )}

            {normalizedSupportedModes.includes("operational") && (
              <button
                onClick={() => applyMode("operational")}
                className="w-full text-left px-3 py-3 text-sm"
              >
                <div className="font-medium">{t("common.operational")}</div>
                <div className="text-xs text-neutral-500">
                  {t("common.structuredExecution")}
                </div>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}