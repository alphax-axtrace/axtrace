"use client";

/* ======================================================================
   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-28
   - ✅ ADD: pass isMiniMode from PortalRoot into AppShell
   - ✅ ADD: pass forcedAppKey from PortalRoot into AppShell
   - ✅ KEEP: ClassicRoot behavior unchanged
   ====================================================================== */

import AppShell from "../AppShell";
import type { AppKey } from "@/components/portal/apps";

export default function ClassicRoot({
  isMiniMode = false,
  forcedAppKey,
}: {
  isMiniMode?: boolean;
  forcedAppKey?: AppKey;
}) {
  return <AppShell isMiniMode={isMiniMode} forcedAppKey={forcedAppKey} />;
}