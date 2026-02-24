"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

export type ChartSpec = {
  type: "bar";
  title: string;
  subtitle?: string;

  xKey: string;
  yKey: string;

  unit?: string; // "SGD" | "%" | "days" | "assets"
  notes?: string;
  source?: string;

  data: Array<Record<string, unknown>>;
};

function isNumber(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

function maxY(chart: ChartSpec): number {
  const ys = chart.data.map((d) => d?.[chart.yKey]).filter(isNumber) as number[];
  return ys.length ? Math.max(...ys) : 0;
}

function cssVar(name: string, fallback?: string) {
  if (typeof window === "undefined") return fallback || "";
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || (fallback || "");
}

function formatValue(
  v: unknown,
  unit?: string,
  opts?: { forAxis?: boolean; smallIntUnit?: boolean }
) {
  if (v == null) return "";
  const forAxis = opts?.forAxis === true;

  if (isNumber(v)) {
    if (unit && unit.toLowerCase() === "assets" && forAxis) {
      return String(Math.round(v));
    }

    if (unit && unit.toLowerCase() === "sgd") {
      try {
        return new Intl.NumberFormat("en-SG", {
          style: "currency",
          currency: "SGD",
          maximumFractionDigits: 0,
        }).format(v);
      } catch {
        return `$${Math.round(v).toLocaleString()}`;
      }
    }

    if (unit === "%") return `${v}%`;

    const maximumFractionDigits = forAxis && v > 0 && v < 5 ? 1 : 0;
    const base = new Intl.NumberFormat("en-SG", { maximumFractionDigits }).format(v);

    return forAxis ? base : unit ? `${base} ${unit}` : base;
  }

  return String(v);
}

// stable-enough, no-crypto, avoids hydration issues
function stableId(input: string) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

export default function ChartBlock({ chart }: { chart: ChartSpec }) {
  if (!chart?.data?.length) return null;

  const { title, subtitle, unit, notes, source } = chart;
  const yMax = maxY(chart);

  const isSmallCount = (unit || "").toLowerCase() === "assets" && yMax <= 6;

  // Theme-safe chart tokens
  const barFill = cssVar("--ax-chart-bar", cssVar("--ax-accent", "#60a5fa") || "#60a5fa");
  const gridStroke = cssVar("--ax-chart-grid", "rgba(255,255,255,0.08)");
  const axisStroke = cssVar("--ax-chart-axis", "rgba(255,255,255,0.72)");
  const axisTickFill = cssVar("--ax-chart-axis", "rgba(255,255,255,0.72)");
  const cursorFill = cssVar("--ax-chart-cursor", "rgba(255,255,255,0.05)");

  const tooltipBg = cssVar("--ax-chart-tooltip-bg", cssVar("--ax-panel", "#0b1220") || "#0b1220");
  const tooltipBorder = cssVar(
    "--ax-chart-tooltip-border",
    cssVar("--ax-border-active", "rgba(255,255,255,0.18)") || "rgba(255,255,255,0.18)"
  );
  const tooltipText = cssVar(
    "--ax-chart-tooltip-text",
    cssVar("--ax-text", "rgba(255,255,255,0.90)") || "rgba(255,255,255,0.90)"
  );

  // unique gradient id per chart instance (prevents collisions in Inspector list)
  const gradId = `axBarGradient_${stableId(`${title}|${subtitle || ""}|${chart.xKey}|${chart.yKey}`)}`;

  return (
    <div
      className="rounded-2xl border p-3"
      style={{ borderColor: "var(--ax-border-active)", background: "var(--ax-panel)" }}
    >
      <div className="mb-2">
        <div className="text-sm font-semibold">{title}</div>
        {subtitle ? <div className="text-xs opacity-70 mt-0.5">{subtitle}</div> : null}
      </div>

      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chart.data} margin={{ top: 6, right: 10, left: 2, bottom: 0 }}>
            {/* Premium grid (softer) */}
            <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" />

            <XAxis
              dataKey={chart.xKey}
              tick={{ fontSize: 12, fill: axisTickFill }}
              axisLine={{ stroke: axisStroke }}
              tickLine={{ stroke: axisStroke, opacity: 0.45 }}
            />

            <YAxis
              tick={{ fontSize: 12, fill: axisTickFill }}
              axisLine={{ stroke: axisStroke }}
              tickLine={{ stroke: axisStroke, opacity: 0.45 }}
              allowDecimals={!isSmallCount}
              tickCount={isSmallCount ? Math.min(6, Math.max(3, yMax + 1)) : undefined}
              domain={isSmallCount ? [0, Math.max(2, Math.ceil(yMax))] : undefined}
              tickFormatter={(v) => formatValue(v, unit, { forAxis: true })}
            />

            <Tooltip
              cursor={{ fill: cursorFill }}
              contentStyle={{
                background: tooltipBg,
                border: `1px solid ${tooltipBorder}`,
                borderRadius: 12,
                color: tooltipText,
                boxShadow: "0 10px 30px rgba(0,0,0,0.35)",
              }}
              labelStyle={{ color: tooltipText, opacity: 0.85, fontSize: 12 }}
              itemStyle={{ color: tooltipText, fontSize: 12 }}
              formatter={(value) => formatValue(value, unit, { forAxis: false })}
              labelFormatter={(label) => String(label ?? "")}
            />

            {/* Subtle bar gradient for “premium SaaS” look */}
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={barFill} stopOpacity={1} />
                <stop offset="100%" stopColor={barFill} stopOpacity={0.78} />
              </linearGradient>
            </defs>

            <Bar dataKey={chart.yKey} fill={`url(#${gradId})`} radius={[10, 10, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {(notes || source) ? (
        <div className="mt-2 text-[11px] opacity-70">
          {notes ? <div>{notes}</div> : null}
          {source ? <div>Source: {source}</div> : null}
        </div>
      ) : null}
    </div>
  );
}