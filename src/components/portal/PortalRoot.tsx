"use client";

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
   Helpers
   ========================================================= */

function modeFromParams(sp: URLSearchParams | null): Mode | null {
  if (!sp) return null;

  const mode = (sp.get("mode") || "").toLowerCase();
  if (mode === "operational") return "operational";
  if (mode === "conversational") return "conversation";

  const ui = (sp.get("ui") || "").toLowerCase();
  if (ui === "workspace") return "operational";
  if (ui === "classic") return "conversation";

  return null;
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
   * Guarantees SSR + first client render match.
   */
  const resolvedMode: Mode = useMemo(() => {
    const fromUrl = modeFromParams(sp);
    if (fromUrl) return fromUrl;
    return initialMode;
  }, [sp, initialMode]);

  const variant: UiVariant = useMemo(
    () => variantFromMode(resolvedMode),
    [resolvedMode]
  );

  /**
   * Sync store once after mount (no flicker)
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
   * Global mode switch (typed, no any)
   */
  useEffect(() => {
    const w = window as Window & {
      __ax_setMode?: (m: Mode) => void;
    };

    w.__ax_setMode = (m: Mode) => {
      setMode(m);

      const params = new URLSearchParams(sp?.toString() ?? "");
      params.set("mode", m === "operational" ? "operational" : "conversational");
      params.delete("ui");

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