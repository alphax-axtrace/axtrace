"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import Sidebar from "./Sidebar";
import type { AppKey } from "./apps";

export default function MobileSidebar({
  open,
  onClose,
  selectedKey,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  selectedKey: AppKey;
  onSelect: (k: AppKey) => void;
}) {
  // Prevent body scroll while drawer is open
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] md:hidden">
      {/* Overlay */}
      <button
        type="button"
        className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
        onClick={onClose}
        aria-label="Close sidebar"
      />

      {/* Drawer */}
      <div
        className="absolute left-0 top-0 h-[100dvh] w-[86vw] max-w-[320px] bg-[var(--ax-panel)] border-r rounded-r-2xl overflow-hidden"
        style={{
          borderColor: "var(--ax-border-active)",
          boxShadow: "0 0 0 1px var(--ax-border-active), 0 18px 60px rgba(0,0,0,.45)",
        }}
      >
        <div
          className="h-12 flex items-center justify-between px-3 border-b"
          style={{ borderColor: "var(--ax-border-active)" }}
        >
          <div className="text-sm font-semibold">Apps</div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-xl flex items-center justify-center hover:bg-[var(--ax-hover)]"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="h-[calc(100dvh-3rem)]">
          <Sidebar
            selectedKey={selectedKey}
            collapsed={false}
            onSelect={(k) => {
              // ✅ update selection first
              onSelect(k);

              // ✅ remove iOS focus outline flash (optional but nice)
              if (document.activeElement instanceof HTMLElement) {
                document.activeElement.blur();
              }

              // ✅ close AFTER active state has rendered
              window.setTimeout(() => onClose(), 120);
            }}
          />
        </div>
      </div>
    </div>
  );
}