/* ======================================================================
   src/i18n/dictionaries/index.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-23
   - ADD: central DICTIONARIES registry
   - REMOVE: direct language imports from multiple files
   - FIX: replace `any` with strongly typed Dictionary structure
   - RESULT: scalable multilingual architecture (add language in one place)
   ====================================================================== */

import en from "./en";
import zhCN from "./zh-CN";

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

/* ================= REGISTRY ================= */

export const DICTIONARIES: Record<AppLanguage, Dictionary> = {
  en,
  "zh-CN": zhCN,
};