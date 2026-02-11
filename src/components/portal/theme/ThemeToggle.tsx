"use client";

import { useEffect, useState } from "react";

type ThemeMode = "light" | "dark";

function getInitialTheme(): ThemeMode {
  if (typeof window === "undefined") return "dark";

  const attr = document.documentElement.getAttribute("data-theme");
  if (attr === "light" || attr === "dark") return attr;

  const saved = localStorage.getItem("ax_theme");
  if (saved === "light" || saved === "dark") return saved;

  const systemDark =
    window.matchMedia?.("(prefers-color-scheme: dark)")?.matches ?? false;

  return systemDark ? "dark" : "light";
}

export default function ThemeToggle() {
  // ✅ lazy init — no setState in any effect
  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme());

  // ✅ effect only syncs external systems
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("ax_theme", theme);
  }, [theme]);

  const isDark = theme === "dark";

  return (
    <button
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className="ax-card flex items-center gap-2 px-3 py-2 text-xs hover:opacity-90 transition"
      type="button"
      aria-label="Toggle theme"
      title="Toggle theme"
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
