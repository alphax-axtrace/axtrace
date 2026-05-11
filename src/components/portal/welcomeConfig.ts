import type { AppKey } from "./apps";
import type { AppLanguage } from "@/i18n/config";
import {
  DICTIONARIES,
  type Dictionary,
  type DictionaryValue,
} from "@/i18n/dictionaries";
import { getAgentContent } from "@/components/portal/agents/getAgentContent";

/* ======================================================================
   src/components/portal/welcomeConfig.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-23
   - REFACTOR: remove hardcoded English strings
   - ADD: i18n-driven welcome content
   - ADD: support array bullets via dictionary
   - KEEP: same WelcomeConfig interface (no UI break)
   - RESULT: multilingual-ready welcome system

   2026-03-23 (registry update)
   - UPDATE: use centralized DICTIONARIES registry
   - REMOVE: direct en / zh-CN imports
   - FIX: no `any`
   - ADD: backward-compatible DEFAULT_WELCOME export
   - ADD: backward-compatible WELCOME_BY_APP export

   2026-03-24
   - ADD: hybrid agent content override path via getAgentContent()
   - ADD: Claims welcome resolved from local agent content first
   - KEEP: dictionary fallback for all other apps
   - KEEP: same public API and return shape
   - KEEP: no UI logic change, resolver-only patch

   2026-03-24 (type fix)
   - FIX: remove invalid comparison against "zh"
   - KEEP: AppLanguage aligned to current union ("en" | "zh-CN")
   ====================================================================== */

export type WelcomeConfig = {
  title: string;
  tagline?: string;
  bullets?: string[];
  cta?: string;
};

type WelcomeDictionarySection = {
  title?: DictionaryValue;
  tagline?: DictionaryValue;
  bullets?: DictionaryValue;
  cta?: DictionaryValue;
};

function getDict(lang: AppLanguage): Dictionary {
  return DICTIONARIES[lang] ?? DICTIONARIES.en;
}

function getWelcomeRoot(dict: Dictionary): Record<string, DictionaryValue> {
  const welcome = dict["welcome"];

  if (welcome && typeof welcome === "object" && !Array.isArray(welcome)) {
    return welcome as Record<string, DictionaryValue>;
  }

  return {};
}

function toWelcomeConfig(section: DictionaryValue | undefined): WelcomeConfig {
  if (!section || typeof section !== "object" || Array.isArray(section)) {
    return {
      title: "AxTrace Platform",
      bullets: [],
    };
  }

  const s = section as WelcomeDictionarySection;

  return {
    title: typeof s.title === "string" ? s.title : "AxTrace Platform",
    tagline: typeof s.tagline === "string" ? s.tagline : undefined,
    bullets: Array.isArray(s.bullets)
      ? s.bullets.filter((item): item is string => typeof item === "string")
      : [],
    cta: typeof s.cta === "string" ? s.cta : undefined,
  };
}

function getHybridWelcomeSection(
  app: AppKey,
  lang: AppLanguage
): WelcomeConfig | null {
  const agentContent = getAgentContent(app, lang);

  if (!agentContent?.welcome) return null;

  return {
    title: agentContent.welcome.title,
    tagline: agentContent.welcome.tagline,
    bullets: agentContent.welcome.bullets,
    cta: agentContent.welcome.cta,
  };
}

function getWelcomeSection(lang: AppLanguage, key: string): WelcomeConfig {
  const dict = getDict(lang);
  const welcomeRoot = getWelcomeRoot(dict);

  const section = welcomeRoot[key];

  if (section) {
    return toWelcomeConfig(section);
  }

  if (key === "default") {
    return toWelcomeConfig(welcomeRoot.default);
  }

  return {
    title: "AxTrace Platform",
    bullets: [],
  };
}

/* ================= PUBLIC API ================= */

export function getWelcomeConfig(
  app: AppKey,
  lang: AppLanguage
): WelcomeConfig {
  const hybrid = getHybridWelcomeSection(app, lang);
  if (hybrid) return hybrid;

  return getWelcomeSection(lang, app);
}

export function getDefaultWelcome(lang: AppLanguage): WelcomeConfig {
  return getWelcomeSection(lang, "default");
}

/* ================= BACKWARD COMPATIBILITY ================= */

export const DEFAULT_WELCOME: WelcomeConfig = getDefaultWelcome("en");

export const WELCOME_BY_APP: Partial<Record<AppKey, WelcomeConfig>> = {
  tracey: getWelcomeConfig("tracey", "en"),
  asset: getWelcomeConfig("asset", "en"),
  hr: getWelcomeConfig("hr", "en"),
  finance_flow: getWelcomeConfig("finance_flow", "en"),
  seo_flow: getWelcomeConfig("seo_flow", "en"),
  scheduler: getWelcomeConfig("scheduler", "en"),
  opsIntake: getWelcomeConfig("opsIntake", "en"),
  sales_traction: getWelcomeConfig("sales_traction", "en"),
  claims: getWelcomeConfig("claims", "en"),
  control_tower: getWelcomeConfig("control_tower", "en"),
  room_control: getWelcomeConfig("room_control", "en"),
  workforce_insight: getWelcomeConfig("workforce_insight", "en"),
  replay: getWelcomeConfig("replay", "en"),
};