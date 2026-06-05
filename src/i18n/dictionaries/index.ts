/* ======================================================================
   src/i18n/dictionaries/index.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-23
   - ADD: central DICTIONARIES registry
   - REMOVE: direct language imports from multiple files
   - FIX: replace `any` with strongly typed Dictionary structure
   - RESULT: scalable multilingual architecture (add language in one place)

   2026-03-31
   - KEEP: full backward compatibility for en / zh-CN
   - ADD: ms-MY and th-TH support (safe fallback to EN)
   - KEEP: strict typing (no any)
   - NOTE: future languages reuse EN until proper dictionaries are added

   2026-04-12
   - FIX: wire real ms-MY dictionary instead of EN fallback
   - KEEP: th-TH on safe EN fallback
   ====================================================================== */

import en from "./en";
import zhCN from "./zh-CN";
import msMY from "./ms-MY";
import thTH from "./th-TH";
import jaJP from "./ja-JP";

import type { AppLanguage } from "../config";

/* ================= TYPES ================= */

/**
 * Recursive dictionary type
 * Supports:
 * - string (labels)
 * - string[] (bullets)
 * - nested objects
 */
export type DictionaryValue =
  | string
  | number
  | boolean
  | string[]
  | { [key: string]: DictionaryValue };

export type Dictionary = {
  [key: string]: DictionaryValue;
};

/* ================= FALLBACK LANG ================= */

/**
 * IMPORTANT:
 * th-TH fallback to EN for now
 * → prevents runtime crash
 * → ensures ZERO breaking change
 * → allows gradual rollout
 */
//dconst thTH: Dictionary = en;

/* ================= REGISTRY ================= */

export const DICTIONARIES: Record<AppLanguage, Dictionary> = {
  en,
  "zh-CN": zhCN,
  "ms-MY": msMY,
  "th-TH": thTH,
  "ja-JP": jaJP,
};