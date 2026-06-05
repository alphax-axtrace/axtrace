import type { AppLanguage } from "@/i18n/config";

const APP_LANGUAGES = [
  "en",
  "zh-CN",
  "ms-MY",
  "th-TH",
  "ja-JP",
] as const satisfies readonly AppLanguage[];

const LOCALE_BY_LANG: Record<AppLanguage, string> = {
  en: "en-SG",
  "zh-CN": "zh-CN",
  "ms-MY": "ms-MY",
  "th-TH": "th-TH",
  "ja-JP": "ja-JP",
};

const WEEKDAY_SHORT_BY_LANG: Record<AppLanguage, string[]> = {
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  "zh-CN": ["周一", "周二", "周三", "周四", "周五", "周六", "周日"],
  "ms-MY": ["Isn", "Sel", "Rab", "Kha", "Jum", "Sab", "Aha"],
  "th-TH": ["จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส.", "อา."],
  "ja-JP": ["月", "火", "水", "木", "金", "土", "日"],
};

export function normalizeAppLanguage(value?: string): AppLanguage {
  if (APP_LANGUAGES.includes(value as AppLanguage)) {
    return value as AppLanguage;
  }

  return "en";
}

export function parseLocalDate(date: string): Date | null {
  const parsed = new Date(`${date}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatWeekdayShort(
  date: string,
  lang: AppLanguage,
): string {
  const parsed = parseLocalDate(date);
  if (!parsed) return "";

  const mondayIndex = (parsed.getDay() + 6) % 7;
  return WEEKDAY_SHORT_BY_LANG[lang][mondayIndex] ?? "";
}

export function formatDayMonthShort(
  date: string,
  lang: AppLanguage,
): string {
  const parsed = parseLocalDate(date);
  if (!parsed) return "";

  if (lang === "zh-CN") {
    return `${parsed.getMonth() + 1}月${parsed.getDate()}日`;
  }

  if (lang === "ja-JP") {
    return `${parsed.getMonth() + 1}月${parsed.getDate()}日`;
  }

  return parsed.toLocaleDateString(LOCALE_BY_LANG[lang], {
    day: "numeric",
    month: "short",
  });
}

export function formatWeekRange(
  days: string[],
  lang: AppLanguage,
): string {
  if (days.length !== 7) return "";

  const first = parseLocalDate(days[0]);
  const last = parseLocalDate(days[6]);

  if (!first || !last) return "";

  if (lang === "zh-CN" || lang === "ja-JP") {
    if (
      first.getFullYear() === last.getFullYear() &&
      first.getMonth() === last.getMonth()
    ) {
      return `${first.getFullYear()}年${first.getMonth() + 1}月${first.getDate()}日 – ${last.getDate()}日`;
    }

    if (first.getFullYear() === last.getFullYear()) {
      return `${first.getFullYear()}年${first.getMonth() + 1}月${first.getDate()}日 – ${
        last.getMonth() + 1
      }月${last.getDate()}日`;
    }

    return `${first.getFullYear()}年${first.getMonth() + 1}月${first.getDate()}日 – ${last.getFullYear()}年${
      last.getMonth() + 1
    }月${last.getDate()}日`;
  }

  const month = last.toLocaleDateString(LOCALE_BY_LANG[lang], {
    month: "long",
  });

  return `${first.getDate()} – ${last.getDate()} ${month} ${last.getFullYear()}`;
}