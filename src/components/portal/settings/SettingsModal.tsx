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

   2026-03-27
   - REFACTOR: split modal body into smaller maintainable components
   - PRESERVE: shell, ESC close, overlay close, and body scroll lock logic
   ====================================================================== */

import { useEffect } from "react";
import SettingsModalBody from "./SettingsModalBody";
import type { ThemePref } from "./settings.types";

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
      if (e.key === "Escape") {
        onClose();
      }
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
            "h-dvh w-screen rounded-none",
            "ax-card overflow-hidden shadow-2xl",
            "md:h-auto md:max-h-[86vh] md:w-full md:max-w-[980px] md:rounded-2xl",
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