/* ======================================================================
   app/page.tsx
   --------------------------------------------------------------
   ✅ Next.js 16 FIX: searchParams can be a Promise → always await
   ✅ SSR safe
   ✅ No hydration mismatch
   ✅ Wrap CSR-bailout hooks (useSearchParams) with Suspense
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
  ui?: string;
  mode?: string;
};

type MaybePromise<T> = T | Promise<T>;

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

  return "workspace";
}

/* =========================================================
   Page
   ========================================================= */

export default async function Page({
  searchParams,
}: {
  searchParams: MaybePromise<Params>;
}) {
  // ✅ Always unwrap (works for both Promise and non-Promise)
  const params = await searchParams;

  const initialVariant: UiVariant = toVariant(params);

  return (
    <Suspense fallback={<div className="h-[100dvh] w-full" />}>
      <PortalRoot initialVariant={initialVariant} />
    </Suspense>
  );
}