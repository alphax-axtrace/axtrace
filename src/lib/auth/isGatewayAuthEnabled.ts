/* ======================================================================
   src/lib/auth/isGatewayAuthEnabled.ts

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-16
   FIX: await async host policy resolution

   Problem
   -------
   `resolveHostPolicy()` returns `Promise<HostPolicy>`, but this helper was
   treating it like a synchronous object and reading:

       policy.useGatewayAuth

   directly.

   This caused the TypeScript error:

       Property 'useGatewayAuth' does not exist on type 'Promise<HostPolicy>'

   Solution
   --------
   - Made `isGatewayAuthEnabled()` async
   - Awaited `resolveHostPolicy(hostname)`
   - Preserved env-flag fallback behavior
   - Kept logic additive and minimal for staging auth migration

   ----------------------------------------------------------------------

   Compatibility note
   ------------------
   Callers of this helper must now use:

       await isGatewayAuthEnabled(hostname)

   inside an async function.

   ====================================================================== */

import { resolveHostPolicy } from "./resolveHostPolicy";

export async function isGatewayAuthEnabled(
  hostname?: string | null
): Promise<boolean> {
  const envFlag =
    process.env.AUTH_USE_GATEWAY === "true" ||
    process.env.NEXT_PUBLIC_USE_AUTH_GATEWAY === "true";

  if (!hostname) {
    return envFlag;
  }

  const policy = await resolveHostPolicy(hostname);
  return envFlag || policy.useGatewayAuth === true;
}