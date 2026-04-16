/* ======================================================================
   src/lib/host/isDemoContext.ts

   PURPOSE
   ----------------------------------------------------------------------
   Detect demo context based on host

   ====================================================================== */

export function isDemoContext(host?: string | null): boolean {
  const h = (host ?? "").toLowerCase();

  if (
    h.includes("demo.axtrace.ai") ||
    h.includes("staging-demo.axtrace.ai")
  ) {
    return true;
  }

  if (h.includes("localhost") && h.includes("demo")) {
    return true;
  }

  return false;
}