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

   CHANGELOG (local timestamp: 2026-03-03 10:xx +08:00)
   - ✅ Mode standardisation:
     • Canonical mode values are "operational" | "conversation"
     • Accepts legacy mode=conversational and normalizes to "conversation"
     • ui=classic normalizes to "conversation"
   - No any; strict types preserved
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
  const mode = (p?.mode || "").toLowerCase().trim();

  if (mode === "operational") return "operational";
  if (mode === "conversation" || mode === "conversational") return "conversation";

  // Legacy: ui=classic implies conversation
  const ui = (p?.ui || "").toLowerCase().trim();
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