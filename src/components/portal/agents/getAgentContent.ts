/* ======================================================================
   src/components/portal/agents/getAgentContent.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-24
   - ADD: central resolver for hybrid agent content
   - ADD: Claims content routing by appKey + lang
   - ADD: fallback for unsupported lang -> en
   - KEEP: local-first resolver for MVP stability
   - KEEP: future-ready for remote override / DB content
   - KEEP: returns null for unsupported agents to avoid UI break

   2026-03-24 (type fix)
   - FIX: keep lang strictly typed as AppLanguage for Record indexing
   - FIX: remove string-based indexing warning on claimsContent
   - KEEP: no logic change

   2026-04-16
   - KEEP: only resolve agent content modules that actually exist
   - KEEP: scheduler and workforce_insight return null until dedicated
           content modules are added
  
  2026-05-05
    - ADD: opsIntake fallback case (return null)
    - KEEP: consistent with workforce_insight behavior
    - KEEP: no content module introduced in Phase 1
    - NOTE: prevents UI break due to missing content
   ====================================================================== */

import type { AppKey } from "../apps";
import type { AppLanguage } from "@/i18n/config";

import {
  claimsContent,
  type AgentContent,
} from "./claims/content";

function normalizeLang(lang: AppLanguage): keyof typeof claimsContent {
  return lang === "zh-CN" ? "zh-CN" : "en";
}

export function getAgentContent(
  appKey: AppKey,
  lang: AppLanguage
): AgentContent | null {
  const normalizedLang: keyof typeof claimsContent = normalizeLang(lang);

  switch (appKey) {
    case "claims":
      return claimsContent[normalizedLang];

    case "scheduler":
      return null;

    case "opsIntake":
      return null;

    case "workforce_insight":
      return null;

    case "payroll":
      return null;

    default:
      return null;
  }
}