"use client";

import { useEffect, useState, useRef } from "react";

function TGCIContent() {
  return (
    <div className="space-y-4 text-sm leading-6" style={{ color: "var(--ax-text)" }}>
      <p>
        TGCI is an at-a-glance trust indicator for TRACEY outputs. Higher TGCI means stronger trace
        signals and fewer governance risks.
      </p>

      <div>
        <div
          className="text-xs font-semibold tracking-wide uppercase mb-2"
          style={{ color: "var(--ax-muted)" }}
        >
          How to interpret
        </div>
        <ul className="space-y-2">
          <li>
            <b>0–39 (Low):</b> limited evidence/trace signals
          </li>
          <li>
            <b>40–69 (Moderate):</b> partial trace signals
          </li>
          <li>
            <b>70–85 (High):</b> strong trace signals
          </li>
          <li>
            <b>86–100 (Verified):</b> strong trace + governance checks passed
          </li>
        </ul>
      </div>

      <div>
        <div
          className="text-xs font-semibold tracking-wide uppercase mb-2"
          style={{ color: "var(--ax-muted)" }}
        >
          Signals considered
        </div>
        <ul className="space-y-2">
          <li>Evidence coverage</li>
          <li>Consistency checks</li>
          <li>Lineage grounding</li>
          <li>Risk flags</li>
        </ul>
      </div>

      {/* Safari-safe: no color-mix */}
      <div
        className="rounded-lg border p-3 text-xs"
        style={{
          borderColor: "var(--ax-border-active)",
          background: "rgba(0,0,0,0.04)",
          color: "var(--ax-muted)",
        }}
      >
        TGCI is a decision-support metric. Exact weighting and scoring logic are internal to AxTrace.
      </div>
    </div>
  );
}

export function TGCIInfoButton() {
  const [open, setOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const popRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  // Detect screen size
  useEffect(() => {
    const check = () => setIsDesktop(window.innerWidth >= 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // Close on ESC
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Close on outside click (desktop only)
  useEffect(() => {
    if (!isDesktop) return;

    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!open) return;
      if (popRef.current?.contains(t)) return;
      if (btnRef.current?.contains(t)) return;
      setOpen(false);
    };

    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, [open, isDesktop]);

  // Lock scroll on mobile only
  useEffect(() => {
    if (!open || isDesktop) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open, isDesktop]);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center justify-center w-7 h-7 rounded-md border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50
                   dark:border-white/10 dark:bg-white/5 dark:text-zinc-200 dark:hover:bg-white/10"
        title="What is TGCI?"
      >
        <span className="text-sm font-bold">i</span>
      </button>

      {open && (
        <>
          {isDesktop ? (
            /* DESKTOP POPOVER — token-based (fixes faint text) */
            <div
              ref={popRef}
              className="absolute right-0 top-9 z-[9999] w-[380px] rounded-xl border p-4 shadow-xl"
              style={{
                background: "var(--ax-bg)",
                color: "var(--ax-text)",
                borderColor: "var(--ax-border-active)",
              }}
              role="dialog"
              aria-label="TGCI explanation"
            >
              <div className="mb-1 text-sm font-semibold" style={{ color: "var(--ax-text)" }}>
                TGCI™ — TRACEY Confidence &amp; Governance Index
              </div>
              <div className="text-xs mb-4" style={{ color: "var(--ax-muted)" }}>
                High-level explanation (no proprietary formula)
              </div>

              <TGCIContent />
            </div>
          ) : (
            /* MOBILE FULLSCREEN SHEET */
            <div className="fixed inset-0 z-[9999]">
              {/* Overlay — no blur */}
              <div className="absolute inset-0 bg-black/35" onClick={() => setOpen(false)} />

              {/* Bottom Sheet */}
              <div
                className="absolute bottom-0 left-0 right-0 rounded-t-2xl shadow-2xl max-h-[90vh] flex flex-col border"
                style={{
                  background: "var(--ax-bg)",
                  color: "var(--ax-text)",
                  borderColor: "var(--ax-border-active)",
                }}
              >
                {/* Handle */}
                <div className="flex justify-center pt-3">
                  <div className="h-1.5 w-12 rounded-full bg-zinc-300 dark:bg-white/20" />
                </div>

                {/* Header */}
                <div className="px-5 pt-4 pb-4 border-b" style={{ borderColor: "var(--ax-border-active)" }}>
                  <div className="text-base font-semibold" style={{ color: "var(--ax-text)" }}>
                    TGCI™ — TRACEY Confidence &amp; Governance Index
                  </div>
                  <div className="text-xs mt-1" style={{ color: "var(--ax-muted)" }}>
                    High-level explanation (no proprietary formula)
                  </div>
                </div>

                {/* Scrollable Content */}
                <div className="px-5 py-5 overflow-auto pb-[calc(env(safe-area-inset-bottom)+5rem)]">
                  <TGCIContent />
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}
