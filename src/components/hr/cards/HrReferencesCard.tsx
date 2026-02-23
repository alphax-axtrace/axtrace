// src/components/hr/cards/HrReferencesCard.tsx
"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ShieldCheck, FileText, ChevronDown, ChevronUp } from "lucide-react";

import { Card } from "@/components/tracey/ui/Card";
import { Badge } from "@/components/tracey/ui/Badge";

type HrRef = {
  title?: string;
  source?: string; // e.g. "Knowledge: HR"
  url?: string; // likely ax://knowledge..., not publicly accessible
  note?: string; // snippet
  score?: number; // 0..1 or 0..100
  position?: number; // rank
  segment_id?: string;
};

function isRunningFromStatusLabel(statusLabel?: string) {
  const s = String(statusLabel ?? "").toLowerCase();
  return (
    s.includes("run") ||
    s.includes("think") ||
    s.includes("execut") ||
    s.includes("build")
  );
}

function scorePct(score?: number) {
  if (typeof score !== "number" || !Number.isFinite(score)) return "—";
  const v = score <= 1 ? Math.round(score * 100) : Math.round(score);
  return `${v}%`;
}

function SkeletonLine({ w = "100%" }: { w?: string }) {
  return (
    <div
      className="h-3 rounded-md animate-pulse"
      style={{
        width: w,
        background: "color-mix(in srgb, var(--ax-text) 10%, transparent)",
        border: "1px solid color-mix(in srgb, var(--ax-text) 12%, transparent)",
      }}
    />
  );
}

function EvidenceSkeletonRow() {
  return (
    <div
      className="w-full rounded-2xl border px-5 py-5"
      style={{
        borderColor: "var(--ax-border-active)",
        background: "var(--ax-panel-2)",
      }}
    >
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
        <div className="min-w-0 flex-1 space-y-2">
          <SkeletonLine w="82%" />
          <SkeletonLine w="58%" />
          <div className="pt-2">
            <SkeletonLine w="68%" />
          </div>
        </div>

        <div className="shrink-0 flex flex-row lg:flex-col items-start lg:items-end gap-2">
          <span
            className="inline-flex items-center rounded-full px-4 py-1.5 text-xs font-semibold"
            style={{
              background: "rgba(255,255,255,0.06)",
              border: "1px solid var(--ax-border-active)",
            }}
          >
            linking…
          </span>
          <Badge tone="neutral">Verifying…</Badge>
        </div>
      </div>
    </div>
  );
}

function metaPillStyle(): React.CSSProperties {
  return {
    background: "rgba(255,255,255,0.06)",
    border: "1px solid var(--ax-border-active)",
    color: "var(--ax-text)",
  };
}

function ledgerHeroStyle(running: boolean): React.CSSProperties {
  return {
    borderColor: "var(--ax-border-active)",
    background: running
      ? "linear-gradient(90deg, rgba(59,130,246,0.10) 0%, rgba(255,255,255,0.02) 100%)"
      : "linear-gradient(90deg, rgba(34,197,94,0.10) 0%, rgba(255,255,255,0.02) 100%)",
  };
}

function statusPillStyle(running: boolean): React.CSSProperties {
  return {
    background: running ? "rgba(59,130,246,0.12)" : "rgba(34,197,94,0.15)",
    border: running
      ? "1px solid rgba(59,130,246,0.28)"
      : "1px solid rgba(34,197,94,0.35)",
  };
}

/**
 * ClampText
 * - Clamps to N lines when collapsed
 * - Shows More/Less only if overflow is detected
 * - No Tailwind line-clamp plugin required
 */
function ClampText({
  text,
  lines = 3,
  expanded,
  onToggle,
  moreLabel = "More",
  lessLabel = "Less",
}: {
  text: string;
  lines?: number;
  expanded: boolean;
  onToggle: () => void;
  moreLabel?: string;
  lessLabel?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [canToggle, setCanToggle] = useState(false);

  const clampedStyle: React.CSSProperties = expanded
    ? {}
    : {
        display: "-webkit-box",
        WebkitBoxOrient: "vertical",
        WebkitLineClamp: lines,
        overflow: "hidden",
      };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const measure = () => {
      // Save current inline styles we might touch
      const prevDisplay = el.style.display;
      const prevOverflow = el.style.overflow;
      const prevWebkitBoxOrient = el.style.getPropertyValue("-webkit-box-orient");
      const prevWebkitLineClamp = el.style.getPropertyValue("-webkit-line-clamp");

      // Force clamped mode for measurement (even if expanded)
      el.style.display = "-webkit-box";
      el.style.setProperty("-webkit-box-orient", "vertical");
      el.style.setProperty("-webkit-line-clamp", String(lines));
      el.style.overflow = "hidden";

      // If content overflows, scrollHeight will exceed clientHeight
      const overflowed = el.scrollHeight > el.clientHeight + 1;
      setCanToggle(overflowed);

      // Restore
      el.style.display = prevDisplay;
      el.style.overflow = prevOverflow;

      if (prevWebkitBoxOrient) {
        el.style.setProperty("-webkit-box-orient", prevWebkitBoxOrient);
      } else {
        el.style.removeProperty("-webkit-box-orient");
      }

      if (prevWebkitLineClamp) {
        el.style.setProperty("-webkit-line-clamp", prevWebkitLineClamp);
      } else {
        el.style.removeProperty("-webkit-line-clamp");
      }
    };

    measure();

    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [lines, text]);

  return (
    <div>
      <div
        ref={ref}
        className="text-sm leading-relaxed break-words whitespace-pre-wrap"
        style={clampedStyle}
      >
        {text}
      </div>

      {canToggle && (
        <button
          type="button"
          onClick={onToggle}
          className="mt-2 inline-flex items-center gap-1 text-xs font-semibold hover:underline"
          style={{
            color: "color-mix(in srgb, var(--ax-accent) 85%, var(--ax-text) 15%)",
          }}
        >
          {expanded ? (
            <>
              {lessLabel} <ChevronUp size={14} />
            </>
          ) : (
            <>
              {moreLabel} <ChevronDown size={14} />
            </>
          )}
        </button>
      )}
    </div>
  );
}

export default function HrReferencesCard({
  references,
  statusLabel,
  title = "Evidence Ledger",
}: {
  references?: HrRef[] | null;
  statusLabel?: string;
  title?: string;
}) {
  const running = useMemo(() => isRunningFromStatusLabel(statusLabel), [statusLabel]);

  const items = useMemo(() => {
    const arr = Array.isArray(references) ? references : [];
    const sorted = [...arr].sort((a, b) => {
      const pa = typeof a.position === "number" ? a.position : 999999;
      const pb = typeof b.position === "number" ? b.position : 999999;
      return pa - pb;
    });
    return sorted.slice(0, 10);
  }, [references]);

  const total = items.length;

  const headline = running ? "Retrieving…" : `${total} Evidence Chunks Attached`;
  const subline = running
    ? "Linking internal knowledge • Audit-ready • Traceable"
    : "Knowledge-linked • 3-line preview • Demo-safe (no external links)";

  // One-open-at-a-time
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <Card title={title}>
      {/* HERO STRIP */}
      <div
        className="mb-4 rounded-2xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        style={ledgerHeroStyle(running)}
      >
        <div className="flex items-center gap-3">
          <div
            className="h-9 w-9 rounded-xl flex items-center justify-center"
            style={{
              border: running
                ? "1px solid rgba(59,130,246,0.35)"
                : "1px solid rgba(34,197,94,0.35)",
              background: running ? "rgba(59,130,246,0.10)" : "rgba(34,197,94,0.10)",
            }}
          >
            <ShieldCheck size={18} />
          </div>

          <div className="text-sm">
            <div className="font-semibold">{headline}</div>
            <div className="text-xs" style={{ color: "var(--ax-muted)" }}>
              {subline}
            </div>
          </div>
        </div>

        <div
          className="self-start sm:self-center rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide"
          style={statusPillStyle(running)}
        >
          {running ? "BUILDING…" : "VERIFIED LEDGER"}
        </div>
      </div>

      {/* BODY */}
      <div className="space-y-4">
        {running ? (
          <>
            <EvidenceSkeletonRow />
            <EvidenceSkeletonRow />
          </>
        ) : total === 0 ? (
          <div
            className="rounded-2xl border px-5 py-5 text-sm"
            style={{
              borderColor: "var(--ax-border-active)",
              background: "var(--ax-panel-2)",
            }}
          >
            <div className="font-semibold">No chunks attached</div>
            <div className="mt-1 text-xs" style={{ color: "var(--ax-muted)" }}>
              Ensure your Dify merge step outputs <code>references</code> as an array of objects.
            </div>
          </div>
        ) : (
          items.map((r, idx) => {
            const id = r.segment_id || `ref-${idx}`;
            const isOpen = openId === id;

            const rank = typeof r.position === "number" ? r.position : idx + 1;
            const match = scorePct(r.score);

            const chunkTitle = r.title?.trim() || "Knowledge Chunk";
            const source = r.source?.trim() || "Knowledge";
            const full = String(r.note ?? "").trim() || "—";

            return (
              <div
                key={id}
                className="w-full rounded-2xl border px-5 py-5 transition-all hover:translate-y-[-2px] hover:shadow-lg"
                style={{
                  borderColor: "var(--ax-border-active)",
                  background: "var(--ax-panel-2)",
                }}
              >
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
                  {/* LEFT */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start gap-3">
                      <div
                        className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
                        style={{
                          border: "1px solid color-mix(in srgb, var(--ax-text) 12%, transparent)",
                          background: "color-mix(in srgb, var(--ax-bg) 92%, white)",
                        }}
                      >
                        <FileText size={18} />
                      </div>

                      <div className="min-w-0">
                        <div className="text-base font-semibold leading-snug break-words">
                          {chunkTitle}
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <span
                            className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
                            style={metaPillStyle()}
                          >
                            {source}
                          </span>
                          <span
                            className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
                            style={metaPillStyle()}
                          >
                            Rank #{rank}
                          </span>
                          <span
                            className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
                            style={metaPillStyle()}
                          >
                            Match {match}
                          </span>
                          <Badge tone="success">Linked</Badge>
                        </div>

                        {/* ✅ 3-line preview, More/Less toggle */}
                        <div className="mt-4">
                          <ClampText
                            text={full}
                            lines={3}
                            expanded={isOpen}
                            onToggle={() => setOpenId(isOpen ? null : id)}
                          />
                        </div>

                        {r.segment_id ? (
                          <div className="mt-3 text-xs font-mono" style={{ color: "var(--ax-muted)" }}>
                            segment_id: {r.segment_id}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  {/* RIGHT */}
                  <div className="shrink-0 flex flex-row lg:flex-col items-start lg:items-end gap-2">
                    <div
                      className="inline-flex items-center rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide"
                      style={{
                        background: "rgba(34,197,94,0.12)",
                        border: "1px solid rgba(34,197,94,0.28)",
                      }}
                    >
                      VERIFIED
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="mt-4 text-xs" style={{ color: "var(--ax-muted)" }}>
        Evidence shown is internal knowledge retrieval output (chunk excerpts).
      </div>
    </Card>
  );
}