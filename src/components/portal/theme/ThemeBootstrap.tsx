"use client";

import { useEffect } from "react";

type ThemePref = "light" | "dark" | "system";
type ThemeMode = "light" | "dark";

function resolveTheme(pref: ThemePref): ThemeMode {
  if (pref === "light" || pref === "dark") return pref;
  const systemDark =
    window.matchMedia?.("(prefers-color-scheme: dark)")?.matches ?? false;
  return systemDark ? "dark" : "light";
}

export default function ThemeBootstrap() {
  useEffect(() => {
    const saved = (localStorage.getItem("ax_theme") as ThemePref | null) ?? "system";
    const pref: ThemePref =
      saved === "light" || saved === "dark" || saved === "system" ? saved : "system";

    const apply = (p: ThemePref) => {
      const mode = resolveTheme(p);
      document.documentElement.setAttribute("data-theme", mode);
    };

    apply(pref);

    // Follow system changes if pref is system
    if (pref === "system") {
      const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
      if (!mq) return;

      const handler = () => apply("system");
      // modern + fallback
      // @ts-ignore
      mq.addEventListener ? mq.addEventListener("change", handler) : mq.addListener(handler);

      return () => {
        // @ts-ignore
        mq.removeEventListener ? mq.removeEventListener("change", handler) : mq.removeListener(handler);
      };
    }
  }, []);

  return null;
}
