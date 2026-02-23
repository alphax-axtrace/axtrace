"use client";

import React, { useEffect, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import ClassicRoot from "./classic/ClassicRoot";
import WorkspaceRoot from "./workspace/WorkspaceRoot";

import {
  PortalSessionProvider,
  usePortalSession,
  type Mode,
} from "@/components/portal/state/PortalSessionStore";

export type UiVariant = "classic" | "workspace";

type Props = {
  initialVariant: UiVariant;
};

function modeFromParams(sp: ReturnType<typeof useSearchParams>): Mode | null {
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

function InnerPortalRoot({ initialVariant }: Props) {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const { mode, setMode, hydrateChatFromLastExecution } = usePortalSession();

  const desiredMode: Mode = useMemo(() => {
    const fromUrl = modeFromParams(sp);
    if (fromUrl) return fromUrl;
    return initialVariant === "workspace" ? "operational" : "conversation";
  }, [sp, initialVariant]);

  // ✅ Safe effect: only synchronizes URL → store
  useEffect(() => {
    if (desiredMode !== mode) {
      if (desiredMode === "conversation") {
        hydrateChatFromLastExecution();
      }
      setMode(desiredMode);
    }
  }, [desiredMode, mode, setMode, hydrateChatFromLastExecution]);

  const variant: UiVariant = useMemo(() => variantFromMode(mode), [mode]);

  // Global mode switch (no remount, no state reset)
  useEffect(() => {
    (window as unknown as { __ax_setMode?: (m: Mode) => void }).__ax_setMode = (m) => {
      if (m === "conversation") hydrateChatFromLastExecution();
      setMode(m);

      const params = new URLSearchParams(sp?.toString() ?? "");
      params.set("mode", m === "operational" ? "operational" : "conversational");
      params.delete("ui");

      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    };

    return () => {
      delete (window as unknown as { __ax_setMode?: (m: Mode) => void }).__ax_setMode;
    };
  }, [hydrateChatFromLastExecution, pathname, router, setMode, sp]);

  return (
    <div className="h-full w-full transition-all duration-200 ease-out">
      {variant === "workspace" ? <WorkspaceRoot /> : <ClassicRoot />}
    </div>
  );
}

export default function PortalRoot({ initialVariant }: Props) {
  return (
    <PortalSessionProvider>
      <InnerPortalRoot initialVariant={initialVariant} />
    </PortalSessionProvider>
  );
}