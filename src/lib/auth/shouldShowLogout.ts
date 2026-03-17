/* ======================================================================
   Controls visibility of Logout button across portal modes
   ====================================================================== */

export type LogoutVisibilityInput = {
  host?: string | null;
  tenantId?: string | null;
  hasSessionUser: boolean;
};

export function shouldShowLogout({
  host,
  tenantId,
  hasSessionUser,
}: LogoutVisibilityInput): boolean {
  if (!hasSessionUser) return false;

  const normalizedHost = (host || "").toLowerCase();
  const normalizedTenant = (tenantId || "").toLowerCase();

  // 🔒 Demo portals (NO logout)
  const isDemoPortal =
    normalizedTenant === "demo" ||
    normalizedHost.includes("demo.axtrace.ai");

  if (isDemoPortal) return false;

  // ✅ All other cases allowed (including shared portal)
  return true;
}