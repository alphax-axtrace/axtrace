"use client";

import type { ThemePref } from "./settings.types";
import ThemeCard from "./ThemeCard";

export default function SettingsGeneralPanel({
  t,
  lang,
  setLang,
  themePref,
  onSelectTheme,
}: {
  t: (key: string) => string;
  lang: string;
  setLang: (lang: "en" | "zh-CN" | "ms-MY") => void;
  themePref: ThemePref;
  onSelectTheme: (pref: ThemePref) => void;
}) {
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
                const next = e.target.value;
                if (next === "zh-CN" || next === "en" || next === "ms-MY") {
                  setLang(next);
                }
              }}
              className="ax-card w-full sm:w-[240px] px-3 py-2 text-sm"
            >
              <option value="en">{t("settings.english")}</option>
              <option value="zh-CN">{t("settings.simplifiedChinese")}</option>
              <option value="ms-MY">{t("settings.bahasaMelayu")}</option>
            </select>
          </div>
        </div>
      </section>
{/*
      <section>C
        <div className="text-sm font-semibold">{t("settings.appearance")}</div>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <ThemeCard
            mode="light"
            title={t("settings.light")}
            selected={themePref === "light"}
            onClick={() => onSelectTheme("light")}
          />
          <ThemeCard
            mode="dark"
            title={t("settings.dark")}
            selected={themePref === "dark"}
            onClick={() => onSelectTheme("dark")}
          />
          <ThemeCard
            mode="system"
            title={t("settings.followSystem")}
            selected={themePref === "system"}
            onClick={() => onSelectTheme("system")}
          />
        </div>
      </section>
*/}
      <section className="border-t border-[var(--ax-border-active)] pt-4">
        <div className="ax-muted text-sm">
          {t("settings.preferenceSavedPerBrowser")}
        </div>
      </section>
    </div>
  );
}