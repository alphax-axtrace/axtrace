"use client";

/* ======================================================================
   src/components/portal/PortalRoot.tsx
   --------------------------------------------------------------
   CHANGELOG (local timestamp: 2026-03-03 +08:00)
   - Standardised "conversation" vs "conversational"
     • Canonical internal Mode: "conversation"
     • Canonical URL param value: mode=conversation
     • Backward compatible: still accepts mode=conversational
   - Kept legacy ui=classic/ui=workspace mapping
   - No any; typed window augmentation
   - Does not change SSR safety: URL still overrides initialMode

   CHANGELOG (local timestamp: 2026-03-03 10:xx +08:00)
   - ✅ Align with backend/cache canonical mode:
     • Ensures URL writes mode=conversation (never conversational)
     • Reads mode=conversational as legacy alias and normalizes to conversation
   - ✅ Ensures mode sync happens once (anti-flicker guard preserved)
   - No behavior change to ui=classic/workspace legacy mapping
   ====================================================================== */

import React, { useMemo, useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import ClassicRoot from "./classic/ClassicRoot";
import WorkspaceRoot from "./workspace/WorkspaceRoot";

import {
  PortalSessionProvider,
  usePortalSession,
  type Mode,
} from "@/components/portal/state/PortalSessionStore";

export type UiVariant = "classic" | "workspace";
export type InitialMode = "operational" | "conversation";

type Props = {
  initialMode: InitialMode;
};

/* =========================================================
   Constants
   ========================================================= */

const URL_MODE_KEY = "mode";
const URL_UI_KEY = "ui";

const URL_MODE_OPERATIONAL = "operational";
const URL_MODE_CONVERSATION = "conversation"; // ✅ canonical
const URL_MODE_CONVERSATIONAL_LEGACY = "conversational"; // ✅ legacy alias

type WindowWithAx = Window & {
  __ax_setMode?: (m: Mode) => void;
};

/* =========================================================
   Helpers
   ========================================================= */

function normalizeModeFromUrl(raw: string): Mode | null {
  const m = raw.toLowerCase().trim();
  if (m === URL_MODE_OPERATIONAL) return "operational";
  if (m === URL_MODE_CONVERSATION) return "conversation";
  if (m === URL_MODE_CONVERSATIONAL_LEGACY) return "conversation"; // legacy alias
  return null;
}

function modeFromParams(sp: URLSearchParams | null): Mode | null {
  if (!sp) return null;

  const modeRaw = sp.get(URL_MODE_KEY);
  if (modeRaw) {
    const normalized = normalizeModeFromUrl(modeRaw);
    if (normalized) return normalized;
  }

  // Legacy support: ui=workspace/classic
  const ui = (sp.get(URL_UI_KEY) || "").toLowerCase();
  if (ui === "workspace") return "operational";
  if (ui === "classic") return "conversation";

  return null;
}

function modeToUrlValue(m: Mode): string {
  return m === "operational" ? URL_MODE_OPERATIONAL : URL_MODE_CONVERSATION;
}

function variantFromMode(mode: Mode): UiVariant {
  return mode === "operational" ? "workspace" : "classic";
}

/* =========================================================
   Inner
   ========================================================= */

function InnerPortalRoot({ initialMode }: Props) {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const { setMode, hydrateChatFromLastExecution } = usePortalSession();

  /**
   * URL overrides SSR initialMode.
   * Keeps SSR + first client render aligned.
   */
  const resolvedMode: Mode = useMemo(() => {
    const fromUrl = modeFromParams(sp);
    return fromUrl ?? initialMode;
  }, [sp, initialMode]);

  const variant: UiVariant = useMemo(
    () => variantFromMode(resolvedMode),
    [resolvedMode]
  );

  /**
   * Sync store once after mount (avoid flicker)
   */
  const syncedRef = useRef(false);

  useEffect(() => {
    if (syncedRef.current) return;
    syncedRef.current = true;

    setMode(resolvedMode);

    if (resolvedMode === "conversation") {
      hydrateChatFromLastExecution();
    }
  }, [resolvedMode, setMode, hydrateChatFromLastExecution]);

  /**
   * Global mode switch (typed)
   * - Writes canonical URL mode=conversation|operational
   * - Removes legacy ui= to avoid conflicts
   */
  useEffect(() => {
    const w = window as WindowWithAx;

    w.__ax_setMode = (m: Mode) => {
      setMode(m);

      const params = new URLSearchParams(sp?.toString() ?? "");
      params.set(URL_MODE_KEY, modeToUrlValue(m)); // ✅ always writes "conversation" not "conversational"
      params.delete(URL_UI_KEY);

      router.replace(`${pathname}?${params.toString()}`, { scroll: false });

      if (m === "conversation") {
        hydrateChatFromLastExecution();
      }
    };

    return () => {
      delete w.__ax_setMode;
    };
  }, [hydrateChatFromLastExecution, pathname, router, setMode, sp]);

  return (
    <div className="h-full w-full transition-all duration-200 ease-out">
      {variant === "workspace" ? <WorkspaceRoot /> : <ClassicRoot />}
    </div>
  );
}

/* =========================================================
   Root
   ========================================================= */

export default function PortalRoot({ initialMode }: Props) {
  return (
    <PortalSessionProvider initialMode={initialMode}>
      <InnerPortalRoot initialMode={initialMode} />
    </PortalSessionProvider>
  );
}