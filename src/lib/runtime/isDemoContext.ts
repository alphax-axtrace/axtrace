/* ======================================================================
   src/lib/runtime/isDemoContext.ts

   PURPOSE
   ----------------------------------------------------------------------
   Detect demo context for UI behavior (mini mode, scheduler default).

   RULES
   ----------------------------------------------------------------------
   Demo if:
   - demo.axtrace.ai
   - staging-demo.axtrace.ai
   - ANY non-axtrace host (localhost / LAN IP / custom domain)
     WITHOUT dev_host param

   NOT demo if:
   - dev_host is present (simulating real host)
   - production/shared portal hosts

   DESIGN
   ----------------------------------------------------------------------
   - no hardcoded IP ranges
   - portable across networks
   - works on any developer machine
   ====================================================================== */

export function isDemoContext(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  const host = window.location.hostname;
  const search = window.location.search;

  // dev_host means we are simulating real environment
  if (search.includes("dev_host")) {
    return false;
  }

  // official demo hosts
  if (host === "demo.axtrace.ai") return true;
  if (host === "staging-demo.axtrace.ai") return true;

  // any non-axtrace domain → treat as demo
  if (!host.endsWith("axtrace.ai")) {
    return true;
  }

  return false;
}