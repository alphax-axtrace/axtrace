"use client";

import { useState } from "react";
import SettingsModal from "./SettingsModal";

type ThemePref = "light" | "dark" | "system";

function readThemePref(): ThemePref {
  const saved = localStorage.getItem("ax_theme");
  if (saved === "light" || saved === "dark" || saved === "system") return saved;
  return "system";
}

export default function SettingsButton() {
  const [open, setOpen] = useState(false);
  const [initialThemePref, setInitialThemePref] = useState<ThemePref>("system");

  const openSettings = () => {
    setInitialThemePref(readThemePref());
    setOpen(true);
  };

  return (
    <>
      <div className="relative group overflow-visible">
        <button
          onClick={openSettings}
          type="button"
          aria-label="Open settings"
          className={[
            "flex h-9 w-9 items-center justify-center rounded-lg",
            "border border-[var(--ax-border-active)]",
            "bg-[var(--ax-panel)]",
            "hover:bg-[var(--ax-panel-2)] transition",
          ].join(" ")}
        >
          {/* SVG gear icon */}
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-[var(--ax-muted)]"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c0 .66.39 1.26 1 1.51.18.08.37.12.56.12H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>

        {/* Hover label ABOVE icon */}
        <div
          className={[
            "pointer-events-none absolute left-1/2 bottom-full -translate-x-1/2 mb-2 z-[9999]",
            "opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all",
            "rounded-md border border-[var(--ax-border-active)]",
            "bg-[var(--ax-panel)] px-2 py-1 text-xs font-medium shadow-lg",
          ].join(" ")}
          style={{ color: "var(--ax-text)" }}
        >
          Settings
        </div>
      </div>

      <SettingsModal
        open={open}
        onClose={() => setOpen(false)}
        initialThemePref={initialThemePref}
      />
    </>
  );
}
