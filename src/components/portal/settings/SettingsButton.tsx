"use client";

import { useState } from "react";
import SettingsModal from "./SettingsModal";

export default function SettingsButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Bottom-left control like Manus */}
      <button
        onClick={() => setOpen(true)}
        type="button"
        className="w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-white/5 flex items-center gap-2"
        aria-label="Open settings"
      >
        <span className="ax-muted">⚙</span>
        <span>Settings</span>
      </button>

      <SettingsModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}
