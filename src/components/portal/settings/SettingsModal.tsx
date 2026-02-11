"use client";

import { useEffect, useState } from "react";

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
}: {
  open: boolean;
  onClose: () => void;
  initialThemePref: ThemePref;
}) {
  const [tab, setTab] = useState<ActiveTab>("Settings");
  const [language, setLanguage] = useState("English");

  // ✅ No setState-in-effect: seed state from prop
  const [themePref, setThemePrefState] = useState<ThemePref>(initialThemePref);

  // Keep state in sync when opening (prop changes when button opens modal)
  if (open && themePref !== initialThemePref) {
    setThemePrefState(initialThemePref);
  }

  // ESC to close (allowed: effect subscribes to external system)
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const leftNav: { key: ActiveTab; label: string }[] = [
    { key: "Account", label: "Account" },
    { key: "Settings", label: "Settings" },
    { key: "Usage", label: "Usage" },
    { key: "Scheduled tasks", label: "Scheduled tasks" },
    { key: "Data controls", label: "Data controls" },
    { key: "Connectors", label: "Connectors" },
  ];

  const selectTheme = (pref: ThemePref) => {
    setThemePrefState(pref);
    applyThemePref(pref);
  };

  return (
    <div className="fixed inset-0 z-[100]">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Dialog */}
      <div className="absolute inset-0 flex items-center justify-center p-4">
        <div className="ax-card w-full max-w-[980px] overflow-hidden shadow-2xl">
          <div className="flex items-stretch">
            {/* Left nav */}
            <div className="w-[280px] border-r border-[var(--ax-border-active)] bg-[var(--ax-panel-2)] p-4">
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

            {/* Right content */}
            <div className="flex-1 p-6">
              <div className="mb-4 flex items-center justify-between">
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
                          className="ax-card w-[240px] px-3 py-2 text-sm"
                        >
                          <option>English</option>
                          <option>中文（简体）</option>
                          <option>中文（繁體）</option>
                        </select>
                      </div>
                    </div>
                  </section>

                  {/* Appearance */}
                    <section>
                    <div className="text-sm font-semibold">Appearance</div>

                    <div className="mt-3 flex flex-wrap gap-6">
                        <ThemeCard mode="light" title="Light" selected={themePref === "light"} onClick={() => selectTheme("light")} />
                        <ThemeCard mode="dark" title="Dark" selected={themePref === "dark"} onClick={() => selectTheme("dark")} />
                        <ThemeCard mode="system" title="Follow System" selected={themePref === "system"} onClick={() => selectTheme("system")} />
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
            </div>
          </div>
        </div>
      </div>
    </div>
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
      className="group w-[160px] text-left"
      aria-pressed={selected}
    >
      {/* Preview tile */}
      <div
        className={[
          "relative h-[86px] w-full overflow-hidden rounded-2xl border transition",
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
            {/* Left half (light) */}
            <div className="absolute inset-y-0 left-0 w-1/2 bg-white">
              <div className="absolute left-4 top-4 h-2 w-10 rounded bg-black/10" />
              <div className="absolute left-4 top-8 h-2 w-16 rounded bg-black/10" />
            </div>

            {/* Right half (dark) */}
            <div className="absolute inset-y-0 right-0 w-1/2 bg-[#1b1f2a]">
              <div className="absolute left-4 top-4 h-2 w-10 rounded bg-white/10" />
              <div className="absolute left-4 top-8 h-2 w-16 rounded bg-white/10" />
            </div>

            {/* Divider */}
            <div className="absolute inset-y-0 left-1/2 w-px bg-black/10" />
          </>
        ) : null}
      </div>

      {/* Label */}
      <div className="mt-3 text-center text-sm font-medium" style={{ color: "var(--ax-text)" }}>
        {title}
      </div>
    </button>
  );
}

