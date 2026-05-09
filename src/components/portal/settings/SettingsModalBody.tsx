"use client";

/* ======================================================================
   src/components/settings/SettingsModalBody.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Internal body layout for Settings modal.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-27
   - REFACTOR: split Settings modal body into maintainable subcomponents
   - FIX: Account tab now renders account-specific tenant runtime card
   - FIX: remove demo-account fallback for all non-settings tabs
   - PRESERVE: existing tab labels, layout, theme selection, and language behavior
   - PRESERVE: mobile and desktop layout behavior
   ====================================================================== */

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/i18n/LanguageProvider";
import SettingsAccountPanel from "./SettingsAccountPanel";
import SettingsGeneralPanel from "./SettingsGeneralPanel";
import SettingsPlaceholderPanel from "./SettingsPlaceholderPanel";
import type { ActiveTab, ThemePref } from "./settings.types";
import { applyThemePref, isAccountTab, isSettingsTab } from "./settings.utils";

export default function SettingsModalBody({
  onClose,
  initialThemePref,
}: {
  onClose: () => void;
  initialThemePref: ThemePref;
}) {
  const { t, lang, setLang } = useI18n();
const router = useRouter();
  const leftNav: { key: ActiveTab; label: string }[] = useMemo(
    () => [
      { key: "Account", label: t("settings.account") },
      { key: "Settings", label: t("settings.title") },
      { key: "Usage", label: t("settings.usage") },
      { key: "Scheduled tasks", label: t("settings.scheduledTasks") },
      { key: "Data controls", label: t("settings.dataControls") },
      { key: "Connectors", label: t("settings.connectors") },
    ],
    [t]
  );

  const [tab, setTab] = useState<ActiveTab>("Settings");
  const [themePref, setThemePrefState] = useState<ThemePref>(initialThemePref);

  const selectTheme = (pref: ThemePref) => {
    setThemePrefState(pref);
    applyThemePref(pref);
  };
async function handleSetLang(nextLang: typeof lang) {
  setLang(nextLang);

  try {
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem("ax:locale", nextLang);
      window.localStorage.setItem("ax:locale", nextLang);
    }

    await fetch("/api/locale", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        locale: nextLang,
      }),
    });

    const currentUrl = new URL(window.location.href);

    currentUrl.searchParams.set("locale", nextLang);

    window.history.replaceState({}, "", currentUrl.toString());

    router.refresh();
  } catch {
    // keep UI locale even if persistence fails
  }
}
  const currentTabLabel = leftNav.find((item) => item.key === tab)?.label ?? tab;

  return (
    <>
      <div className="md:hidden flex h-12 items-center justify-between border-b border-[var(--ax-border-active)] bg-[var(--ax-panel)] px-3">
        <div className="text-sm font-semibold">{t("settings.title")}</div>
        <button
          onClick={onClose}
          className="ax-muted rounded-lg px-2 py-1 hover:bg-white/5"
          type="button"
          aria-label={t("common.close")}
        >
          ✕
        </button>
      </div>

      <div className="md:hidden border-b border-[var(--ax-border-active)] bg-[var(--ax-panel)]">
        <div className="overflow-x-auto px-3 py-2">
          <div className="flex min-w-max gap-2">
            {leftNav.map((item) => {
              const active = item.key === tab;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={[
                    "shrink-0 rounded-full border px-3 py-1.5 text-xs transition",
                    active
                      ? "border-[var(--ax-border-active)] bg-white/10"
                      : "border-transparent hover:bg-white/5",
                  ].join(" ")}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex h-[calc(100dvh-3rem-3rem)] md:h-auto md:items-stretch">
        <div className="hidden w-[280px] border-r border-[var(--ax-border-active)] bg-[var(--ax-panel-2)] p-4 md:block">
          <div className="mb-4 flex items-center gap-2">
            <div className="text-base font-semibold">AxTrace</div>
            <div className="ax-muted text-sm">{t("settings.title")}</div>
          </div>

          <nav className="space-y-1">
            {leftNav.map((item) => {
              const active = item.key === tab;
              return (
                <button
                  key={item.key}
                  onClick={() => setTab(item.key)}
                  className={[
                    "w-full rounded-xl px-3 py-2 text-left text-sm transition",
                    active
                      ? "border border-[var(--ax-border-active)] bg-white/10"
                      : "hover:bg-white/5",
                  ].join(" ")}
                  type="button"
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="mt-6 border-t border-[var(--ax-border-active)] pt-4">
            <button
              className="w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-white/5"
              type="button"
              onClick={onClose}
            >
              {t("settings.getHelp")}
            </button>
          </div>
        </div>

        <div className="min-w-0 flex-1 overflow-y-auto bg-[var(--ax-panel)]">
          <div className="p-4 md:p-6">
            <div className="mb-4 hidden items-center justify-between md:flex">
              <div className="text-lg font-semibold">{currentTabLabel}</div>
              <button
                onClick={onClose}
                className="ax-muted rounded-lg px-2 py-1 hover:bg-white/5"
                type="button"
                aria-label={t("common.close")}
              >
                ✕
              </button>
            </div>

            <div className="mb-4 md:hidden">
              <div className="text-base font-semibold">{currentTabLabel}</div>
            </div>

            {isSettingsTab(tab) ? (
              <SettingsGeneralPanel
                t={t}
                lang={lang}
                setLang={handleSetLang}
                themePref={themePref}
                onSelectTheme={selectTheme}
              />
            ) : isAccountTab(tab) ? (
              <SettingsAccountPanel t={t} />
            ) : (
              <SettingsPlaceholderPanel t={t} title={currentTabLabel} />
            )}

            <div style={{ height: "env(safe-area-inset-bottom, 0px)" }} />
          </div>
        </div>
      </div>
    </>
  );
}