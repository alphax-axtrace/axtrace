/* ======================================================================
   src/app/login/page.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Server entry for AxTrace Login page.

   This component intentionally does NOT contain login logic.
   All interactive behavior lives in LoginPageClient.

   The server component simply mounts the client login UI
   inside a Suspense boundary.

   ======================================================================

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-09
   - ✅ DOCUMENTATION: added architecture comments
   - Clarified that LoginPage is a server wrapper for LoginPageClient
   - No behavioral changes

   2026-03-09
   - ✅ KEEP: dynamic = "force-dynamic"
     - ensures login page is always rendered dynamically
     - prevents Next.js static optimization caching login state

   2026-03-09
   - ✅ KEEP: Suspense wrapper
     - protects hydration if LoginPageClient loads async data
     - avoids blocking SSR

   ====================================================================== */
import { Suspense } from "react";
import LoginPageClient from "./LoginPageClient";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginPageClient />
    </Suspense>
  );
}