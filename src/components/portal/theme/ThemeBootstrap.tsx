"use client";

import { useEffect } from "react";

type ThemePref = "light" | "dark" | "system";
type ThemeMode = "light" | "dark";

type LegacyMQL = MediaQueryList & {
  addListener?: (listener: (this: MediaQueryList, ev: MediaQueryListEvent) => void) => void;
  removeListener?: (listener: (this: MediaQueryList, ev: MediaQueryListEvent) => void) => void;
};

function resolveTheme(pref: ThemePref): ThemeMode {
  if (pref === "light" || pref === "dark") return pref;
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  return systemDark ? "dark" : "light";
}

export default function ThemeBootstrap() {
  useEffect(() => {
    const stored = localStorage.getItem("ax_theme");
    const pref: ThemePref =
      stored === "light" || stored === "dark" || stored === "system"
        ? stored
        : "system";

    const apply = (p: ThemePref) => {
      document.documentElement.setAttribute("data-theme", resolveTheme(p));
    };

    apply(pref);

    if (pref !== "system") return;

    const mql = window.matchMedia("(prefers-color-scheme: dark)") as LegacyMQL;

    const handler = () => apply("system");

    // Modern browsers
    if (typeof mql.addEventListener === "function") {
      mql.addEventListener("change", handler);
      return () => mql.removeEventListener("change", handler);
    }

    // Legacy Safari fallback (only if present)
    if (typeof mql.addListener === "function") {
      mql.addListener(handler);
      return () => mql.removeListener?.(handler);
    }
  }, []);

  return null;
}
