/* ======================================================================
   app/page.tsx
   --------------------------------------------------------------
   ✅ SSR safe
   ✅ No hydration mismatch
   ✅ Fix: wrap CSR-bailout hooks (useSearchParams) with Suspense
   ✅ Supports legacy ?ui=
   ✅ Supports investor ?mode=
   ✅ Default = workspace (Investor demo ready)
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

  // ✅ Required in Next.js when descendants use useSearchParams()
  return (
    <Suspense fallback={<div className="h-[100dvh] w-full" />}>
      <PortalRoot initialVariant={initialVariant} />
    </Suspense>
  );
}