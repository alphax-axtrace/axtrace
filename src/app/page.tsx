/* ======================================================================
   app/page.tsx
   --------------------------------------------------------------
   ✅ SSR safe
   ✅ No hydration mismatch
   ✅ Supports legacy ?ui=
   ✅ Supports investor ?mode=
   ✅ Default = workspace (Investor demo ready)
   ✅ FIX: Wrap client tree in <Suspense> to satisfy useSearchParams() rule
   ====================================================================== */

import { Suspense } from "react";
import PortalRoot, { type UiVariant } from "@/components/portal/PortalRoot";

/* =========================================================
   Types
   ========================================================= */

type Params = {
  ui?: string; // legacy flag
  mode?: string; // investor flag
};

/* =========================================================
   Variant Resolver
   ========================================================= */

function toVariant(p?: Params): UiVariant {
  const mode = (p?.mode || "").toLowerCase();

  // Investor param takes priority
  if (mode === "operational") return "workspace";
  if (mode === "conversational") return "classic";

  const ui = (p?.ui || "").toLowerCase();

  // Legacy support
  if (ui === "workspace") return "workspace";
  if (ui === "classic") return "classic";

  // ✅ Default (Investor demo safe)
  return "workspace";
}

/* =========================================================
   Page
   ========================================================= */

export default async function Page({
  searchParams,
}: {
  searchParams: Params;
}) {
  const initialVariant: UiVariant = toVariant(searchParams);

  // ✅ Required if any child uses useSearchParams() (directly/indirectly)
  return (
    <Suspense fallback={null}>
      <PortalRoot initialVariant={initialVariant} />
    </Suspense>
  );
}