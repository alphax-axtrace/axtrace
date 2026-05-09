"use client";

import type { AppLanguage } from "@/i18n/config";
import { getEnabledLanguages } from "@/i18n/languages";
import type { ThemePref } from "./settings.types";

export default function SettingsGeneralPanel({
  t,
  lang,
  setLang,
  themePref,
  onSelectTheme,
}: {
  t: (key: string) => string;
  lang: AppLanguage;
  setLang: (lang: AppLanguage) => void;
  themePref: ThemePref;
  onSelectTheme: (pref: ThemePref) => void;
}) {
  const languageOptions = getEnabledLanguages();

  return (
    <div className="space-y-8">
      <section>
        <div className="ax-muted text-xs font-semibold uppercase tracking-wide">
          {t("settings.general")}
        </div>

        <div className="mt-3">
          <div className="text-sm font-semibold">{t("settings.language")}</div>
          <div className="mt-2">
            <select
              value={lang}
              onChange={(e) => {
                const next = e.target.value as AppLanguage;

                if (languageOptions.some((item) => item.code === next)) {
                  setLang(next);
                }
              }}
              className="ax-card w-full sm:w-[240px] px-3 py-2 text-sm"
            >
              {languageOptions.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.nativeLabel}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="border-t border-[var(--ax-border-active)] pt-4">
        <div className="ax-muted text-sm">
          {t("settings.preferenceSavedPerBrowser")}
        </div>
      </section>
    </div>
  );
}