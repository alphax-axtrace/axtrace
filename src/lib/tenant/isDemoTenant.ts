import { parseTenantInfoFromBrowser }
from "@/components/portal/tenantLabel";

export function isDemoTenant(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  const info = parseTenantInfoFromBrowser();

  return info.tenant === "demo";
}