"use client";

import { useRef, useState } from "react";
import { Card } from "../ui/Card";
import { Badge } from "../ui/Badge";
import type { TraceyReport } from "../types";

type TraceyStatus = TraceyReport["header"]["status"];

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

export function AuditMetadataCard({
  audit,
  status,
}: {
  audit?: TraceyReport["audit"];
  status?: TraceyStatus;
}) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  async function copyToClipboard(text: string) {
    if (!text) return;

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        setCopied(true);
      } catch {
        // ignore
      }
    } finally {
      if (copyTimerRef.current != null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 900);
    }
  }

  if (!audit) return null;

  const isRunning = status === "RUNNING";

  const hash = audit.decisionHash ?? "";
  const ts = audit.executionTimestamp ?? "";

  const hasRecordedCore = Boolean(hash && ts);
  const badgeText = isRunning ? "Pending" : hasRecordedCore ? "Recorded" : "Pending";
  const badgeTone = isRunning ? "neutral" : hasRecordedCore ? "success" : "neutral";

  const shortHash =
    hash && hash.length > 16 ? `${hash.slice(0, 10)}…${hash.slice(-6)}` : hash;

  return (
    <Card title="Audit & Governance Metadata">
      {/* Top status */}
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="text-xs" style={{ color: "var(--ax-muted)" }}>
          Immutable execution record for governance review.
        </div>

        <Badge tone={badgeTone}>{badgeText}</Badge>
      </div>

      {/* =========================
         MOBILE VIEW
         ========================= */}
      <div className="md:hidden space-y-3">
        <div
          className="rounded-xl border p-4 transition-all active:scale-[0.99]"
          style={{
            borderColor: "var(--ax-border-active)",
            background: "var(--ax-panel-2)",
            color: "var(--ax-text)",
          }}
        >
          <div className="text-sm font-semibold leading-snug">
            {audit.engine} • {audit.traceMode}
          </div>

          <div className="text-xs mt-1" style={{ color: "var(--ax-muted)" }}>
            Execution:{" "}
            {isRunning ? <span className="inline-block align-middle w-[180px]"><SkeletonLine w="100%" /></span> : (ts || "—")}
          </div>

          <div className="mt-3 text-sm space-y-2">
            <div className="flex items-baseline justify-between gap-3">
              <div className="text-xs" style={{ color: "var(--ax-muted)" }}>
                Decision Hash
              </div>

              <div className="flex items-center gap-2 min-w-0">
                <div className="font-mono text-xs truncate max-w-[200px]">
                  {isRunning ? "computing…" : (shortHash || "—")}
                </div>

                {!!hash && !isRunning ? (
                  <button
                    type="button"
                    onClick={() => void copyToClipboard(hash)}
                    className="text-xs px-2 py-1 rounded-md border transition-all active:scale-[0.99] hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
                    style={{
                      borderColor: "var(--ax-border-active)",
                      background: "var(--ax-panel)",
                      color: "var(--ax-muted)",
                    }}
                  >
                    {copied ? "Copied" : "Copy"}
                  </button>
                ) : null}
              </div>
            </div>

            <div className="flex items-baseline justify-between gap-3">
              <div className="text-xs" style={{ color: "var(--ax-muted)" }}>
                Evidence Nodes Queried
              </div>
              <div className="text-sm font-semibold">
                {isRunning ? "—" : (audit.evidenceNodesQueried ?? "—")}
              </div>
            </div>
          </div>

          {!!hash && !isRunning ? (
            <div
              className="text-xs mt-3 font-mono break-all"
              style={{ color: "var(--ax-muted)" }}
              title={hash}
            >
              {hash}
            </div>
          ) : null}
        </div>
      </div>

      {/* =========================
         DESKTOP VIEW
         ========================= */}
      <div
        className="hidden md:block rounded-2xl border overflow-hidden mt-1"
        style={{
          borderColor: "var(--ax-border-active)",
          background: "var(--ax-panel-2)",
        }}
      >
        <div className="overflow-x-auto">
          <table className="min-w-[560px] w-full text-sm">
            <thead
              className="text-xs uppercase tracking-wide"
              style={{
                color: "var(--ax-muted)",
                background: "var(--ax-panel)",
                borderBottom: "1px solid var(--ax-border-active)",
              }}
            >
              <tr>
                <th className="text-left py-3 px-4 w-[240px]">Field</th>
                <th className="text-left py-3 px-4">Value</th>
              </tr>
            </thead>

            <tbody style={{ color: "var(--ax-text)" }}>
              <tr style={{ borderTop: "1px solid var(--ax-border-active)" }}>
                <td className="py-3 px-4 font-semibold">Engine</td>
                <td className="py-3 px-4">{audit.engine}</td>
              </tr>

              <tr style={{ borderTop: "1px solid var(--ax-border-active)" }}>
                <td className="py-3 px-4 font-semibold">Trace Mode</td>
                <td className="py-3 px-4">{audit.traceMode}</td>
              </tr>

              <tr style={{ borderTop: "1px solid var(--ax-border-active)" }}>
                <td className="py-3 px-4 font-semibold">Execution Time</td>
                <td className="py-3 px-4">
                  {isRunning ? <SkeletonLine w="260px" /> : (ts || "—")}
                </td>
              </tr>

              <tr style={{ borderTop: "1px solid var(--ax-border-active)" }}>
                <td className="py-3 px-4 font-semibold">Decision Hash</td>
                <td className="py-3 px-4">
                  {isRunning ? (
                    <div className="space-y-2">
                      <SkeletonLine w="360px" />
                      <div className="text-xs" style={{ color: "var(--ax-muted)" }}>
                        Computing deterministic digest…
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-3">
                        <div className="font-mono text-xs break-all">{hash || "—"}</div>

                        {!!hash ? (
                          <button
                            type="button"
                            onClick={() => void copyToClipboard(hash)}
                            className="shrink-0 text-xs px-2 py-1 rounded-md border transition-all active:scale-[0.99] hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
                            style={{
                              borderColor: "var(--ax-border-active)",
                              background: "var(--ax-panel)",
                              color: "var(--ax-muted)",
                            }}
                          >
                            {copied ? "Copied" : "Copy"}
                          </button>
                        ) : null}
                      </div>

                      <div className="text-xs mt-1" style={{ color: "var(--ax-muted)" }}>
                        Deterministic digest of prompt + answer + execution timestamp.
                      </div>
                    </>
                  )}
                </td>
              </tr>

              <tr style={{ borderTop: "1px solid var(--ax-border-active)" }}>
                <td className="py-3 px-4 font-semibold">Evidence Nodes Queried</td>
                <td className="py-3 px-4">
                  {isRunning ? "—" : (audit.evidenceNodesQueried ?? "—")}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-2 text-xs" style={{ color: "var(--ax-muted)" }}>
        Provides audit defensibility for enterprise governance and compliance review.
      </div>
    </Card>
  );
}