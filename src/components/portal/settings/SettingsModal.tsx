"use client";

/* ======================================================================
   src/components/settings/SettingsModal.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-23
   FEAT: multilingual-safe MVP labels for Settings modal
   - add useI18n() for visible labels
   - preserve original modal structure, state, and behavior
   - preserve theme selection logic and remount behavior
   - preserve ESC close and body scroll lock behavior

   2026-03-23 (update)
   - FIX: wire language dropdown to LanguageProvider
   - dropdown now updates global app language via setLang()
   - preserve original layout and theme behavior
   ====================================================================== */

import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/i18n/LanguageProvider";

type ThemePref = "light" | "dark" | "system";
type ActiveTab =
  | "Account"
  | "Settings"
  | "Usage"
  | "Scheduled tasks"
  | "Data controls"
  | "Connectors";

function applyThemePref(pref: ThemePref) {
  localStorage.setItem("ax_theme", pref);

  const mode =
    pref === "light" || pref === "dark"
      ? pref
      : (window.matchMedia?.("(prefers-color-scheme: dark)")?.matches ?? false)
        ? "dark"
        : "light";

  document.documentElement.setAttribute("data-theme", mode);
}

export default function SettingsModal({
  open,
  onClose,
  initialThemePref,
  openKey,
}: {
  open: boolean;
  onClose: () => void;
  initialThemePref: ThemePref;
  openKey: number;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;

    const body = document.body;
    const prevOverflow = body.style.overflow;
    const prevTouchAction = body.style.touchAction;

    body.style.overflow = "hidden";
    body.style.touchAction = "none";

    return () => {
      body.style.overflow = prevOverflow;
      body.style.touchAction = prevTouchAction;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100]">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
        aria-label="Close settings"
      />

      <div className="absolute inset-0 flex items-center justify-center p-0 md:p-4">
        <div
          className={[
            "w-screen h-dvh rounded-none",
            "md:h-auto md:max-h-[86vh] md:w-full md:max-w-[980px] md:rounded-2xl",
            "overflow-hidden shadow-2xl",
            "ax-card",
          ].join(" ")}
          style={{
            paddingTop: "env(safe-area-inset-top, 0px)",
            paddingBottom: "env(safe-area-inset-bottom, 0px)",
          }}
        >
          <SettingsModalBody
            key={openKey}
            onClose={onClose}
            initialThemePref={initialThemePref}
          />
        </div>
      </div>
    </div>
  );
}

function SettingsModalBody({
  onClose,
  initialThemePref,
}: {
  onClose: () => void;
  initialThemePref: ThemePref;
}) {
  const { t, lang, setLang } = useI18n();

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

  return (
    <>
      {/* ===== Mobile Top Bar ===== */}
      <div className="md:hidden h-12 border-b border-[var(--ax-border-active)] flex items-center justify-between px-3 bg-[var(--ax-panel)]">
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

      {/* ===== Mobile Tabs (horizontal, no squish) ===== */}
      <div className="md:hidden border-b border-[var(--ax-border-active)] bg-[var(--ax-panel)]">
        <div className="px-3 py-2 overflow-x-auto">
          <div className="flex gap-2 min-w-max">
            {leftNav.map((item) => {
              const active = item.key === tab;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={[
                    "shrink-0 rounded-full px-3 py-1.5 text-xs transition border",
                    active
                      ? "bg-white/10 border-[var(--ax-border-active)]"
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

      {/* ===== Main Layout ===== */}
      <div className="flex h-[calc(100dvh-3rem-3rem)] md:h-auto md:items-stretch">
        {/* Left nav (Desktop only) */}
        <div className="hidden md:block w-[280px] border-r border-[var(--ax-border-active)] bg-[var(--ax-panel-2)] p-4">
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
                      ? "bg-white/10 border border-[var(--ax-border-active)]"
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

        {/* Right content (scrolls on mobile) */}
        <div className="flex-1 min-w-0 overflow-y-auto bg-[var(--ax-panel)]">
          <div className="p-4 md:p-6">
            {/* Desktop header row */}
            <div className="hidden md:flex mb-4 items-center justify-between">
              <div className="text-lg font-semibold">
                {leftNav.find((item) => item.key === tab)?.label ?? tab}
              </div>
              <button
                onClick={onClose}
                className="ax-muted rounded-lg px-2 py-1 hover:bg-white/5"
                type="button"
                aria-label={t("common.close")}
              >
                ✕
              </button>
            </div>

            {/* Mobile section title */}
            <div className="md:hidden mb-4">
              <div className="text-base font-semibold">
                {leftNav.find((item) => item.key === tab)?.label ?? tab}
              </div>
            </div>

            {tab !== "Settings" ? (
              <div className="ax-muted">
                <div className="ax-card p-4">
                  <div className="text-sm font-semibold text-[var(--ax-text)]">
                    {t("settings.demoVersion")}
                  </div>
                  <div className="mt-1 text-sm">{t("settings.demoAccount")}</div>
                </div>
              </div>
            ) : (
              <div className="space-y-8">
                {/* General */}
                <section>
                  <div className="ax-muted text-xs font-semibold uppercase tracking-wide">
                    {t("settings.general")}
                  </div>
                  <div className="mt-3">
                    <div className="text-sm font-semibold">
                      {t("settings.language")}
                    </div>
                    <div className="mt-2">
                      <select
                        value={lang}
                        onChange={(e) => {
                          const next = e.target.value;
                          if (next === "zh-CN" || next === "en") {
                            setLang(next);
                          }
                        }}
                        className="ax-card w-full sm:w-[240px] px-3 py-2 text-sm"
                      >
                        <option value="en">{t("settings.english")}</option>
                        <option value="zh-CN">
                          {t("settings.simplifiedChinese")}
                        </option>
                      </select>
                    </div>
                  </div>
                </section>

                {/* Appearance */}
                <section>
                  <div className="text-sm font-semibold">
                    {t("settings.appearance")}
                  </div>
                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <ThemeCard
                      mode="light"
                      title={t("settings.light")}
                      selected={themePref === "light"}
                      onClick={() => selectTheme("light")}
                    />
                    <ThemeCard
                      mode="dark"
                      title={t("settings.dark")}
                      selected={themePref === "dark"}
                      onClick={() => selectTheme("dark")}
                    />
                    <ThemeCard
                      mode="system"
                      title={t("settings.followSystem")}
                      selected={themePref === "system"}
                      onClick={() => selectTheme("system")}
                    />
                  </div>
                </section>

                {/* Footer */}
                <section className="border-t border-[var(--ax-border-active)] pt-4">
                  <div className="ax-muted text-sm">
                    {t("settings.preferenceSavedPerBrowser")}
                  </div>
                </section>
              </div>
            )}

            <div style={{ height: "env(safe-area-inset-bottom, 0px)" }} />
          </div>
        </div>
      </div>
    </>
  );
}

function ThemeCard({
  title,
  selected,
  onClick,
  mode,
}: {
  title: string;
  selected: boolean;
  onClick: () => void;
  mode: "light" | "dark" | "system";
}) {
  return (
    <button
      onClick={onClick}
      type="button"
      className="group w-full text-left"
      aria-pressed={selected}
    >
      <div
        className={[
          "relative h-[96px] w-full overflow-hidden rounded-2xl border transition",
          selected
            ? "border-[var(--ax-accent)] ring-2 ring-[var(--ax-accent)]"
            : "border-[var(--ax-border-active)] group-hover:border-[var(--ax-muted)]",
        ].join(" ")}
        style={{ background: "var(--ax-panel)" }}
      >
        {mode === "light" ? (
          <div className="absolute inset-0 bg-white">
            <div className="absolute left-4 top-4 h-2 w-10 rounded bg-black/10" />
            <div className="absolute left-4 top-8 h-2 w-16 rounded bg-black/10" />
            <div className="absolute left-4 top-12 h-2 w-12 rounded bg-black/10" />
          </div>
        ) : null}

        {mode === "dark" ? (
          <div className="absolute inset-0 bg-[#1b1f2a]">
            <div className="absolute left-4 top-4 h-2 w-10 rounded bg-white/10" />
            <div className="absolute left-4 top-8 h-2 w-16 rounded bg-white/10" />
            <div className="absolute left-4 top-12 h-2 w-12 rounded bg-white/10" />
          </div>
        ) : null}

        {mode === "system" ? (
          <>
            <div className="absolute inset-y-0 left-0 w-1/2 bg-white">
              <div className="absolute left-4 top-4 h-2 w-10 rounded bg-black/10" />
              <div className="absolute left-4 top-8 h-2 w-16 rounded bg-black/10" />
            </div>
            <div className="absolute inset-y-0 right-0 w-1/2 bg-[#1b1f2a]">
              <div className="absolute left-4 top-4 h-2 w-10 rounded bg-white/10" />
              <div className="absolute left-4 top-8 h-2 w-16 rounded bg-white/10" />
            </div>
            <div className="absolute inset-y-0 left-1/2 w-px bg-black/10" />
          </>
        ) : null}
      </div>

      <div
        className="mt-3 text-center text-sm font-medium"
        style={{ color: "var(--ax-text)" }}
      >
        {title}
      </div>
    </button>
  );
}