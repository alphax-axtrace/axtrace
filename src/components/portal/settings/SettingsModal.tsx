"use client";

import { useEffect, useMemo, useState } from "react";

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
  openKey: number; // ✅ forces remount per open
}) {
  // ESC to close (allowed: subscribe/unsubscribe)
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  // Lock background scroll while open (allowed: external system update)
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
      {/* Backdrop */}
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
        aria-label="Close settings"
      />

      {/* Dialog wrapper */}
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
          {/* ✅ Remount body on each open (resets tab/theme cleanly) */}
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
  const leftNav: { key: ActiveTab; label: string }[] = useMemo(
    () => [
      { key: "Account", label: "Account" },
      { key: "Settings", label: "Settings" },
      { key: "Usage", label: "Usage" },
      { key: "Scheduled tasks", label: "Scheduled tasks" },
      { key: "Data controls", label: "Data controls" },
      { key: "Connectors", label: "Connectors" },
    ],
    []
  );

  // ✅ seeded once per open due to key remount
  const [tab, setTab] = useState<ActiveTab>("Settings");
  const [language, setLanguage] = useState("English");
  const [themePref, setThemePrefState] = useState<ThemePref>(initialThemePref);

  const selectTheme = (pref: ThemePref) => {
    setThemePrefState(pref);
    applyThemePref(pref);
  };

  return (
    <>
      {/* ===== Mobile Top Bar ===== */}
      <div className="md:hidden h-12 border-b border-[var(--ax-border-active)] flex items-center justify-between px-3 bg-[var(--ax-panel)]">
        <div className="text-sm font-semibold">Settings</div>
        <button
          onClick={onClose}
          className="ax-muted rounded-lg px-2 py-1 hover:bg-white/5"
          type="button"
          aria-label="Close"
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
            <div className="ax-muted text-sm">Settings</div>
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
              Get help
            </button>
          </div>
        </div>

        {/* Right content (scrolls on mobile) */}
        <div className="flex-1 min-w-0 overflow-y-auto bg-[var(--ax-panel)]">
          <div className="p-4 md:p-6">
            {/* Desktop header row */}
            <div className="hidden md:flex mb-4 items-center justify-between">
              <div className="text-lg font-semibold">{tab}</div>
              <button
                onClick={onClose}
                className="ax-muted rounded-lg px-2 py-1 hover:bg-white/5"
                type="button"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            {/* Mobile section title */}
            <div className="md:hidden mb-4">
              <div className="text-base font-semibold">{tab}</div>
            </div>

            {tab !== "Settings" ? (
              <div className="ax-muted">
                <div className="ax-card p-4">
                  <div className="text-sm font-semibold text-[var(--ax-text)]">
                    Coming soon
                  </div>
                  <div className="mt-1 text-sm">
                    This section is a placeholder for your MVP.
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-8">
                {/* General */}
                <section>
                  <div className="ax-muted text-xs font-semibold uppercase tracking-wide">
                    General
                  </div>
                  <div className="mt-3">
                    <div className="text-sm font-semibold">Language</div>
                    <div className="mt-2">
                      <select
                        value={language}
                        onChange={(e) => setLanguage(e.target.value)}
                        className="ax-card w-full sm:w-[240px] px-3 py-2 text-sm"
                      >
                        <option>English</option>
                        <option>中文（简体）</option>
                        <option>中文（繁體）</option>
                      </select>
                    </div>
                  </div>
                </section>

                {/* Appearance (mobile stacks nicely) */}
                <section>
                  <div className="text-sm font-semibold">Appearance</div>
                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <ThemeCard
                      mode="light"
                      title="Light"
                      selected={themePref === "light"}
                      onClick={() => selectTheme("light")}
                    />
                    <ThemeCard
                      mode="dark"
                      title="Dark"
                      selected={themePref === "dark"}
                      onClick={() => selectTheme("dark")}
                    />
                    <ThemeCard
                      mode="system"
                      title="Follow System"
                      selected={themePref === "system"}
                      onClick={() => selectTheme("system")}
                    />
                  </div>
                </section>

                {/* Footer */}
                <section className="border-t border-[var(--ax-border-active)] pt-4">
                  <div className="ax-muted text-sm">
                    Preference is saved per browser (localStorage). You can later
                    extend this to per-tenant settings.
                  </div>
                </section>
              </div>
            )}

            {/* safe-area bottom spacing */}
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
