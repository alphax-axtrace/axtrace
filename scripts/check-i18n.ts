/* ======================================================================
   scripts/check-i18n.ts

   PURPOSE
   ----------------------------------------------------------------------
   Strict type-safe i18n key consistency checker.

   Checks all active static dictionaries against EN:
   - zh-CN
   - ms-MY
   - th-TH
   - ja-JP

   KEEP:
   - no any
   - strict DictionaryValue typing
   - CI-safe failure
   ====================================================================== */

import en from "../src/i18n/dictionaries/en";
import zhCN from "../src/i18n/dictionaries/zh-CN";
import msMY from "../src/i18n/dictionaries/ms-MY";
import thTH from "../src/i18n/dictionaries/th-TH";
import jaJP from "../src/i18n/dictionaries/ja-JP";

import type {
  Dictionary,
  DictionaryValue,
} from "../src/i18n/dictionaries";

/* ================= TYPES ================= */

type LanguageCheckTarget = {
  label: string;
  dictionary: Dictionary;
};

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

function reportMissingKeys(args: {
  sourceLabel: string;
  targetLabel: string;
  sourceKeys: string[];
  targetKeys: string[];
}): number {
  const missingKeys = args.sourceKeys.filter(
    (key) => !args.targetKeys.includes(key)
  );

  if (missingKeys.length === 0) {
    return 0;
  }

  console.log(`❌ Missing in ${args.targetLabel}:`);
  missingKeys.forEach((key) => console.log("   -", key));
  console.log("");

  return missingKeys.length;
}

function runCheck(): void {
  const enKeys = flatten(en);

  const targets: LanguageCheckTarget[] = [
    {
      label: "zh-CN",
      dictionary: zhCN,
    },
    {
      label: "ms-MY",
      dictionary: msMY,
    },
    {
      label: "th-TH",
      dictionary: thTH,
    },
    {
      label: "ja-JP",
      dictionary: jaJP,
    },
  ];

  console.log("=================================");
  console.log("🌐 I18N CHECK REPORT");
  console.log("=================================\n");

  let totalMissing = 0;

  for (const target of targets) {
    const targetKeys = flatten(target.dictionary);

    totalMissing += reportMissingKeys({
      sourceLabel: "en",
      targetLabel: target.label,
      sourceKeys: enKeys,
      targetKeys,
    });

    totalMissing += reportMissingKeys({
      sourceLabel: target.label,
      targetLabel: "en",
      sourceKeys: targetKeys,
      targetKeys: enKeys,
    });
  }

  if (totalMissing === 0) {
    console.log("✅ All keys matched (EN ↔ zh-CN / ms-MY / th-TH / ja-JP)");
    return;
  }

  process.exit(1);
}

runCheck();