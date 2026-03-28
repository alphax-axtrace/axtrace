"use client";

/* ======================================================================
   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-28
   - ✅ ADD: pass isMiniMode from PortalRoot into AppShell
   - ✅ KEEP: ClassicRoot behavior unchanged
   ====================================================================== */

import AppShell from "../AppShell";

export default function ClassicRoot({
  isMiniMode = false,
}: {
  isMiniMode?: boolean;
}) {
  return <AppShell isMiniMode={isMiniMode} />;
}