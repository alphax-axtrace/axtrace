"use client";

import React from "react";
import { Card } from "../ui/Card";
import { Badge } from "../ui/Badge";
import type { TraceyReport } from "../types";
import { ShieldCheck } from "lucide-react";

/* =========================================================
   Helpers
   ========================================================= */

type TraceyStatus = TraceyReport["header"]["status"];

function openEvidence(url?: string) {
  if (!url) return;
  window.open(url, "_blank", "noopener,noreferrer");
}

function domainTone(domain?: string) {
  const d = String(domain || "").toLowerCase();
  if (d.includes("govern")) return "governance";
  if (d.includes("commercial")) return "commercial";
  if (d.includes("legal")) return "legal";
  if (d.includes("security")) return "security";
  return "neutral";
}

function domainChipStyle(domain?: string): React.CSSProperties {
  const tone = domainTone(domain);

  if (tone === "governance") {
    return { background: "rgba(59,130,246,0.12)", border: "1px solid rgba(59,130,246,0.28)" };
  }
  if (tone === "commercial") {
    return { background: "rgba(245,158,11,0.12)", border: "1px solid rgba(245,158,11,0.28)" };
  }
  if (tone === "legal") {
    return { background: "rgba(168,85,247,0.12)", border: "1px solid rgba(168,85,247,0.28)" };
  }
  if (tone === "security") {
    return { background: "rgba(34,197,94,0.10)", border: "1px solid rgba(34,197,94,0.26)" };
  }

  return { background: "rgba(255,255,255,0.06)", border: "1px solid var(--ax-border-active)" };
}

function formatUrl(url?: string): { host: string; path: string } {
  if (!url) return { host: "", path: "" };
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    const path = u.pathname.replace(/^\//, "").replace(/\//g, " / ");
    return { host, path };
  } catch {
    return { host: String(url), path: "" };
  }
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
          <SkeletonLine w="80%" />
          <SkeletonLine w="60%" />
          <div className="pt-2">
            <SkeletonLine w="55%" />
          </div>
        </div>

        <div className="shrink-0 flex flex-row lg:flex-col items-start lg:items-end gap-2">
          <span
            className="inline-flex items-center rounded-full px-4 py-1.5 text-xs font-semibold"
            style={{ background: "rgba(255,255,255,0.06)", border: "1px solid var(--ax-border-active)" }}
          >
            linking…
          </span>
          <Badge tone="neutral">Partial</Badge>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   Component
   ========================================================= */

export function EvidenceLedgerCard({
  evidence,
  status,
}: {
  evidence: TraceyReport["evidence"];
  status?: TraceyStatus;
}) {
  const isRunning = status === "RUNNING";

  const items = evidence?.items ?? [];
  const total = items.length;
  const verifiedCount = items.filter((x) => x.status === "Verified").length;
  const partialCount = items.filter((x) => x.status === "Partial").length;

  const headline = isRunning ? "Assessing…" : `${verifiedCount}/${total} Sources Verified`;

  const subline = isRunning
    ? `Linking evidence… ${partialCount}/${total} • Audit-ready • Traceable`
    : "Evidence-linked • Audit-ready • Traceable";

  return (
    <Card title="Evidence Ledger">
      {/* ===== PREMIUM SUMMARY STRIP ===== */}
      <div
        className="mb-4 rounded-2xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        style={{
          borderColor: "var(--ax-border-active)",
          background:
            "linear-gradient(90deg, rgba(34,197,94,0.08) 0%, rgba(255,255,255,0.02) 100%)",
        }}
      >
        <div className="flex items-center gap-3">
          <div
            className="h-9 w-9 rounded-xl flex items-center justify-center"
            style={{
              border: "1px solid rgba(34,197,94,0.35)",
              background: "rgba(34,197,94,0.10)",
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
          style={{
            background: isRunning ? "rgba(59,130,246,0.12)" : "rgba(34,197,94,0.15)",
            border: isRunning ? "1px solid rgba(59,130,246,0.28)" : "1px solid rgba(34,197,94,0.35)",
          }}
        >
          {isRunning ? "VERIFYING…" : "VERIFIED LEDGER"}
        </div>
      </div>

      {/* ===== EVIDENCE LIST ===== */}
      <div className="space-y-4">
        {isRunning ? (
          <>
            <EvidenceSkeletonRow />
            <EvidenceSkeletonRow />
          </>
        ) : (
          items.map((item) => {
            const isVerified = item.status === "Verified";
            const { host, path } = formatUrl(item.url);

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => openEvidence(item.url)}
                className="w-full text-left rounded-2xl border px-5 py-5 transition-all hover:translate-y-[-2px] hover:shadow-lg focus:outline-none"
                style={{
                  borderColor: "var(--ax-border-active)",
                  background: "var(--ax-panel-2)",
                }}
              >
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
                  {/* LEFT SIDE */}
                  <div className="flex gap-4 min-w-0">
                    {/* ✅ REMOVED ID PILL COMPLETELY */}

                    <div className="min-w-0">
                      <div className="text-base font-semibold leading-snug break-words">
                        {item.title}
                      </div>

                      <div className="mt-2 text-xs break-words">
                        <span className="font-semibold">{host}</span>
                        {path && (
                          <span style={{ color: "var(--ax-muted)" }}>
                            {" "}
                            / {path}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* RIGHT SIDE */}
                  <div className="flex flex-row lg:flex-col items-start lg:items-end gap-2 shrink-0">
                    {item.domain ? (
                      <span
                        className="inline-flex items-center rounded-full px-4 py-1.5 text-xs font-semibold"
                        style={{
                          color: "var(--ax-text)",
                          ...domainChipStyle(item.domain),
                        }}
                      >
                        {item.domain}
                      </span>
                    ) : (
                      <span
                        className="inline-flex items-center rounded-full px-4 py-1.5 text-xs font-semibold"
                        style={domainChipStyle("neutral")}
                      >
                        source
                      </span>
                    )}

                    <Badge tone={isVerified ? "success" : "neutral"}>{item.status}</Badge>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>

      <div className="mt-4 text-xs" style={{ color: "var(--ax-muted)" }}>
        Evidence is cryptographically trace-linked to the decision brief for audit replay.
      </div>
    </Card>
  );
}