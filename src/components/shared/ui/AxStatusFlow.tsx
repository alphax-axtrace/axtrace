"use client";

import React from "react";

export type AxStatusFlowStepState = "done" | "current" | "idle" | "error";

export type AxStatusColorKey =
  | "green"
  | "amber"
  | "purple"
  | "orange"
  | "blue"
  | "slate"
  | "red";

export type AxStatusFlowStep = {
  id: string;
  label: React.ReactNode;
  subLabel?: React.ReactNode;
  state: AxStatusFlowStepState;
  colorKey?: AxStatusColorKey;
  tooltip?: React.ReactNode;
};

type AxStatusFlowProps = {
  steps: AxStatusFlowStep[];
  compact?: boolean;
  className?: string;
};

function getColorKeyClassName(colorKey: AxStatusColorKey): string {
  switch (colorKey) {
    case "green":
      return "border-emerald-600 bg-emerald-600 text-white";
    case "amber":
      return "border-amber-500 bg-amber-500 text-white";
    case "purple":
      return "border-purple-600 bg-purple-600 text-white";
    case "orange":
      return "border-orange-500 bg-orange-500 text-white";
    case "blue":
      return "border-blue-600 bg-blue-600 text-white";
    case "slate":
      return "border-slate-500 bg-slate-500 text-white";
    case "red":
      return "border-red-600 bg-red-600 text-white";
  }
}

function getStepClassName(
  state: AxStatusFlowStepState,
  colorKey?: AxStatusColorKey,
): string {
  if (colorKey && state !== "idle") {
    return getColorKeyClassName(colorKey);
  }

  switch (state) {
    case "done":
      return "border-emerald-600 bg-emerald-600 text-white";
    case "error":
      return "border-red-600 bg-red-600 text-white";
    case "current":
      return "border-blue-600 bg-white text-blue-600 dark:bg-slate-950";
    case "idle":
    default:
      return "border-slate-300 bg-slate-200 text-slate-400 dark:border-slate-700 dark:bg-slate-800";
  }
}

function getStepSymbol(state: AxStatusFlowStepState): string {
  switch (state) {
    case "done":
      return "✓";
    case "error":
      return "×";
    case "current":
    case "idle":
    default:
      return "";
  }
}

function AxStatusFlowTooltip({ children }: { children: React.ReactNode }) {
  return (
    <span className="group relative inline-flex items-center">
      <span className="ml-1 cursor-help text-slate-400">ⓘ</span>
      <span className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 hidden max-w-[220px] -translate-x-1/2 rounded-md bg-slate-900 px-3 py-1.5 text-xs text-white shadow-lg group-hover:block">
        {children}
        <span className="absolute left-1/2 top-full h-2 w-2 -translate-x-1/2 rotate-45 bg-slate-900" />
      </span>
    </span>
  );
}

export default function AxStatusFlow({
  steps,
  compact = false,
  className = "",
}: AxStatusFlowProps) {
  if (!steps.length) {
    return null;
  }

  const gridTemplateColumns = {
    gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))`,
  };

  return (
    <div className={["relative w-full", className].filter(Boolean).join(" ")}>
      <div className="relative grid gap-2" style={gridTemplateColumns}>
        {steps.length > 1 ? (
          <div className="absolute left-[8%] right-[8%] top-[14px] h-px bg-slate-200 dark:bg-slate-800" />
        ) : null}

        {steps.map((step) => (
          <div key={step.id} className="relative z-10 min-w-0 text-center">
            <div className="flex items-center justify-center">
              <div
                className={[
                  "flex items-center justify-center rounded-full border-2 font-bold",
                  compact ? "h-6 w-6 text-[10px]" : "h-7 w-7 text-[11px]",
                  getStepClassName(step.state, step.colorKey),
                ].join(" ")}
              >
                {getStepSymbol(step.state)}
              </div>
            </div>

            <div
              className={[
                "mt-2 font-bold text-slate-900 dark:text-slate-100",
                compact ? "text-[10px]" : "text-[11px]",
              ].join(" ")}
            >
              <span className="inline-flex items-center justify-center gap-1">
                {step.label}
                {step.tooltip ? (
                  <AxStatusFlowTooltip>{step.tooltip}</AxStatusFlowTooltip>
                ) : null}
              </span>
            </div>

            {step.subLabel ? (
              <div
                className={[
                  "mt-1 whitespace-pre-line leading-4 text-slate-500 dark:text-slate-400",
                  compact ? "text-[9px]" : "text-[10px]",
                ].join(" ")}
              >
                {step.subLabel}
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
