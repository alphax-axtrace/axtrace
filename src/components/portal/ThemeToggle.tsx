"use client";

import type { ThemeMode } from "./theme/useTheme";

export function ThemeToggle({
  theme,
  onToggle,
}: {
  theme: ThemeMode;
  onToggle: () => void;
}) {
  const isDark = theme === "dark";

  return (
    <button
      onClick={onToggle}
      className="ax-card flex items-center gap-2 px-3 py-2 text-xs hover:opacity-90 transition"
      aria-label="Toggle theme"
      type="button"
    >
      <span className="ax-muted">{isDark ? "Dark" : "Light"}</span>

      <span className="relative inline-flex h-5 w-9 items-center rounded-full border border-[var(--ax-border-active)] bg-[var(--ax-panel-2)]">
        <span
          className={[
            "inline-block h-4 w-4 transform rounded-full transition bg-[var(--ax-accent)]",
            isDark ? "translate-x-4" : "translate-x-1",
          ].join(" ")}
        />
      </span>
    </button>
  );
}
