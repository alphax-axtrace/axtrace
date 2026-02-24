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

function formatValue(v: unknown, unit?: string, opts?: { forAxis?: boolean; smallIntUnit?: boolean }) {
  if (v == null) return "";
  const forAxis = opts?.forAxis === true;

  if (isNumber(v)) {
    // Special: "assets" on axis -> show plain integer (NO unit) to prevent duplicate ticks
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

    // For axis: avoid rounding everything to 0 when values are small
    const maximumFractionDigits = forAxis && v > 0 && v < 5 ? 1 : 0;
    const base = new Intl.NumberFormat("en-SG", { maximumFractionDigits }).format(v);

    // On axis, keep it clean. Unit can be in tooltip/card title/subtitle.
    return forAxis ? base : unit ? `${base} ${unit}` : base;
  }

  return String(v);
}

export default function ChartBlock({ chart }: { chart: ChartSpec }) {
  if (!chart?.data?.length) return null;

  const { title, subtitle, unit, notes, source } = chart;
  const yMax = maxY(chart);

  // If we are showing small integer counts (0–3), force clean integer ticks
  const isSmallCount = (unit || "").toLowerCase() === "assets" && yMax <= 6;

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
          <BarChart data={chart.data}>
            <CartesianGrid strokeDasharray="3 3" />

            <XAxis dataKey={chart.xKey} tick={{ fontSize: 12 }} />

            <YAxis
              tick={{ fontSize: 12 }}
              allowDecimals={!isSmallCount}
              tickCount={isSmallCount ? Math.min(6, Math.max(3, yMax + 1)) : undefined}
              domain={isSmallCount ? [0, Math.max(2, Math.ceil(yMax))] : undefined}
              tickFormatter={(v) => formatValue(v, unit, { forAxis: true })}
            />

            <Tooltip
              formatter={(value) => formatValue(value, unit, { forAxis: false })}
              labelFormatter={(label) => String(label ?? "")}
            />

            <Bar dataKey={chart.yKey} />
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