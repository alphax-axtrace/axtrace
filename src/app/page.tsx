/* ======================================================================
   app/page.tsx
   --------------------------------------------------------------
   ✅ Next.js 16 FIX: searchParams can be a Promise → always await
   ✅ SSR safe
   ✅ No hydration mismatch (mode is SSR-derived)
   ✅ Wrap CSR-bailout hooks (useSearchParams) with Suspense
   ✅ Supports legacy ?ui=
   ✅ Supports investor ?mode=
   ✅ Default = operational (workspace)
   ====================================================================== */

import { Suspense } from "react";
import PortalRoot from "@/components/portal/PortalRoot";

/* =========================================================
   Types
   ========================================================= */

type Params = {
  ui?: string;
  mode?: string;
};

type MaybePromise<T> = T | Promise<T>;

export type InitialMode = "operational" | "conversation";

/* =========================================================
   Mode Resolver
   ========================================================= */

function toInitialMode(p?: Params): InitialMode {
  const mode = (p?.mode || "").toLowerCase();

  if (mode === "operational") return "operational";
  if (mode === "conversational" || mode === "conversation")
    return "conversation";

  // Legacy: ui=classic implies conversational
  const ui = (p?.ui || "").toLowerCase();
  if (ui === "classic") return "conversation";

  // Default (Investor demo safe)
  return "operational";
}

/* =========================================================
   Page
   ========================================================= */

export default async function Page({
  searchParams,
}: {
  searchParams: MaybePromise<Params>;
}) {
  const params = await searchParams;

  const initialMode: InitialMode = toInitialMode(params);

  return (
    <Suspense fallback={<div className="h-[100dvh] w-full" />}>
      <PortalRoot initialMode={initialMode} />
    </Suspense>
  );
}