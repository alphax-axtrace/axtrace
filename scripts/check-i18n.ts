/* ======================================================================
   scripts/check-i18n.ts

   PURPOSE
   ----------------------------------------------------------------------
   Strict type-safe i18n key consistency checker

   - NO `any`
   - Fully aligned with DictionaryValue
   - Detects missing keys between en / zh-CN

   RESULT
   ----------------------------------------------------------------------
   Safe for production usage and CI enforcement
   ====================================================================== */

import en from "../src/i18n/dictionaries/en";
import zh from "../src/i18n/dictionaries/zh-CN";

import type {
  Dictionary,
  DictionaryValue,
} from "../src/i18n/dictionaries";

/* ================= TYPE GUARDS ================= */

function isRecord(
  value: DictionaryValue
): value is Record<string, DictionaryValue> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

/* ================= FLATTEN ================= */

function flatten(
  obj: Dictionary,
  prefix = ""
): string[] {
  const keys: string[] = [];

  for (const key in obj) {
    const value = obj[key];
    const fullKey = prefix ? `${prefix}.${key}` : key;

    if (isRecord(value)) {
      keys.push(...flatten(value, fullKey));
    } else {
      keys.push(fullKey);
    }
  }

  return keys;
}

/* ================= CHECK ================= */

function runCheck(): void {
  const enKeys = flatten(en);
  const zhKeys = flatten(zh);

  const missingInZh = enKeys.filter((k) => !zhKeys.includes(k));
  const missingInEn = zhKeys.filter((k) => !enKeys.includes(k));

  console.log("=================================");
  console.log("🌐 I18N CHECK REPORT");
  console.log("=================================\n");

  if (missingInZh.length === 0 && missingInEn.length === 0) {
    console.log("✅ All keys matched (EN ↔ ZH)");
    return;
  }

  if (missingInZh.length > 0) {
    console.log("❌ Missing in zh-CN:");
    missingInZh.forEach((k) => console.log("   -", k));
    console.log("");
  }

  if (missingInEn.length > 0) {
    console.log("❌ Missing in en:");
    missingInEn.forEach((k) => console.log("   -", k));
    console.log("");
  }

  process.exit(1);
}

runCheck();