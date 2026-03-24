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

    default:
      return null;
  }
}