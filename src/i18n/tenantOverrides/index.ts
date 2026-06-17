/* ======================================================================
   src/i18n/tenantOverrides/index.ts
   ====================================================================== */

import alphaxtecOverrides from "./alphaxtec";
import infinixOverrides from "./infinix";

import type { TenantLanguageOverrideRegistry } from "../tenantOverrides";

export const TENANT_OVERRIDES: Record<string, TenantLanguageOverrideRegistry> =
  {
    alphaxtec: alphaxtecOverrides,
    infinix: infinixOverrides,
  };
