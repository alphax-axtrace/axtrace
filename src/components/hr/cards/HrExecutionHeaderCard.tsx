// src/components/hr/cards/HrExecutionHeaderCard.tsx
"use client";

import { useMemo, useSyncExternalStore } from "react";
import { Card } from "@/components/tracey/ui/Card";
import { Badge } from "@/components/tracey/ui/Badge";
import { ProgressBar } from "@/components/tracey/ui/ProgressBar";

type BadgeTone = "neutral" | "success" | "warning" | "danger";

function toneForConfidence(score?: number): BadgeTone {
  if (typeof score !== "number" || !Number.isFinite(score)) return "neutral";
  if (score >= 85) return "success";
  if (score >= 65) return "warning";
  return "danger";
}

function clampInt(n: number) {
  return Math.max(0, Math.min(100, Math.round(n)));
}

/**
 * Tiny global ticker (no React state, no effects).
 * Uses setInterval for reliability (RAF can be throttled aggressively).
 */
const __axTicker = (() => {
  let t = 0;
  let timer: ReturnType<typeof setInterval> | 0 = 0;
  const listeners = new Set<() => void>();

  const ensureRunning = () => {
    if (timer) return;
    // 80ms feels “live” without being heavy
    timer = setInterval(() => {
      t++;
      listeners.forEach((fn) => fn());
    }, 80);
  };

  const ensureStopped = () => {
    if (!timer) return;
    clearInterval(timer);
    timer = 0;
  };

  return {
    getSnapshot() {
      return t;
    },
    subscribe(fn: () => void) {
      listeners.add(fn);
      ensureRunning();
      return () => {
        listeners.delete(fn);
        if (listeners.size === 0) ensureStopped();
      };
    },
  };
})();

function smoothStep01(x: number) {
  const v = Math.max(0, Math.min(1, x));
  return v * v * (3 - 2 * v);
}

/**
 * Deterministic "live" confidence during run:
 * - ramps up smoothly and hovers under target
 * - snaps to target when isRunning becomes false
 */
function liveConfidence(tick: number, target: number) {
  const duration = 36; // ~2.9s at 80ms tick
  const ceiling = Math.max(10, Math.min(97, target - 1));
  const start = Math.min(ceiling, 12);

  const p = smoothStep01(tick / duration);
  const base = start + (ceiling - start) * p;

  // tiny wobble, never exceeds ceiling
  const wobble = Math.sin(tick / 3.2) * 0.7 + Math.sin(tick / 7.7) * 0.35;

  return clampInt(Math.min(ceiling, base + wobble));
}

export default function HrExecutionHeaderCard({
  title = "HR • Workspace",
  statusLabel = "Ready",
  confidence,
  subtitle,
  isRunning = false,
}: {
  title?: string;
  statusLabel?: string;
  confidence?: number; // final confidence from backend
  subtitle?: string;
  isRunning?: boolean;
}) {
  const target = useMemo(() => {
    if (typeof confidence !== "number" || !Number.isFinite(confidence)) return undefined;
    return clampInt(confidence);
  }, [confidence]);

  // ✅ Subscribe only when running; otherwise no rerenders from ticker
  const tick = useSyncExternalStore(
    isRunning ? __axTicker.subscribe : () => () => {},
    __axTicker.getSnapshot,
    __axTicker.getSnapshot
  );

  const shown =
    isRunning && typeof target === "number" ? liveConfidence(tick, target) : target;

  const tone = toneForConfidence(shown);

  return (
    <Card title={title} className="p-3 sm:p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Badge tone={tone}>{statusLabel}</Badge>
            {isRunning ? (
              <span className="text-xs opacity-60">• live</span>
            ) : null}
          </div>

          {subtitle ? <div className="mt-2 text-sm opacity-80">{subtitle}</div> : null}
        </div>

        {typeof shown === "number" ? (
          <div className="shrink-0 text-right">
            <div className="text-xs opacity-70">Confidence</div>
            <div className="text-lg font-semibold leading-tight">{shown}%</div>
          </div>
        ) : null}
      </div>

      {typeof shown === "number" ? (
        <div className="mt-3">
          <ProgressBar value={shown} />
        </div>
      ) : null}
    </Card>
  );
}