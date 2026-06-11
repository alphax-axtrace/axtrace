import type { OeeMetricChildRow, OeeMetricWorkCenterRow } from "./types";

type Props = {
  rows: OeeMetricWorkCenterRow[];
  selectedId: string | null;
  selectedChildId: string | null;
  onSelectWorkCenter: (row: OeeMetricWorkCenterRow) => void;
  onSelectChild: (
    row: OeeMetricWorkCenterRow,
    child: OeeMetricChildRow,
  ) => void;
};

function toneClass(
  tone: "default" | "good" | "warning" | "bad" = "default",
): string {
  if (tone === "good") return "text-emerald-700";
  if (tone === "warning") return "text-amber-700";
  if (tone === "bad") return "text-red-600";
  return "text-slate-700";
}

export function OeeMobileWorkCenterCards({
  rows,
  selectedId,
  selectedChildId,
  onSelectWorkCenter,
  onSelectChild,
}: Props) {
  return (
    <div className="mt-3 space-y-2 md:hidden">
      {rows.map((row) => {
        const isSelected = selectedId === row.id && !selectedChildId;

        return (
          <div
            key={row.id}
            className={`rounded-2xl border p-3 shadow-sm transition ${
              isSelected
                ? "border-blue-300 bg-blue-50"
                : "border-slate-100 bg-white"
            }`}
          >
            <button
              type="button"
              onClick={() => onSelectWorkCenter(row)}
              className="w-full text-left"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-black text-slate-950">
                    {row.workCenterCode}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    {row.plantId} · {row.workCenterName ?? "-"}
                  </div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                {row.metrics.map((metric) => (
                  <Metric
                    key={`${row.id}_${metric.label}`}
                    label={metric.label}
                    value={metric.value}
                    tone={metric.tone}
                  />
                ))}
              </div>
            </button>

            {(row.children ?? []).length > 0 ? (
              <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-2">
                {(row.children ?? []).slice(0, 5).map((child) => {
                  const isChildSelected =
                    selectedId === row.id && selectedChildId === child.id;

                  return (
                    <button
                      key={child.id}
                      type="button"
                      onClick={() => onSelectChild(row, child)}
                      className={`w-full rounded-xl px-2 py-2 text-left text-xs transition ${
                        isChildSelected
                          ? "bg-blue-50"
                          : "bg-slate-50 hover:bg-blue-50/40"
                      }`}
                    >
                      <div className="font-bold text-slate-900">
                        {child.label}
                      </div>
                      <div className="text-slate-500">
                        {child.sublabel ?? "-"}
                      </div>
                      {child.meta ? (
                        <div className="mt-0.5 text-[10px] font-semibold text-blue-600">
                          {child.meta}
                        </div>
                      ) : null}

                      <div className="mt-2 grid grid-cols-2 gap-2">
                        {child.metrics.map((metric) => (
                          <Metric
                            key={`${child.id}_${metric.label}`}
                            label={metric.label}
                            value={metric.value ?? "-"}
                            tone={metric.tone ?? "default"}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function Metric({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: string;
  tone?: "default" | "good" | "warning" | "bad";
}) {
  return (
    <div className="rounded-xl bg-slate-50 px-2 py-2">
      <div className="text-[10px] font-bold text-slate-400">{label}</div>
      <div className={`mt-1 font-black ${toneClass(tone)}`}>{value}</div>
    </div>
  );
}
