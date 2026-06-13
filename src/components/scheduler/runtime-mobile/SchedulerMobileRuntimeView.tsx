"use client";

import { useMemo, useState } from "react";
import { useI18n } from "@/i18n/LanguageProvider";
import type {
  QuickLoadShift,
  QuickLoadWorkerWeekRow,
} from "@/components/scheduler/quickload/types";
import RuntimeWorkerWeekMatrix from "./RuntimeWorkerWeekMatrix";

type RuntimeFilter = "pt" | "ft" | "floater";
type FilterPanel = "outlet" | "type" | "workers" | null;

type Props = {
  tenantId: string;
  rows: QuickLoadWorkerWeekRow[];
  startDate: string;
};

function compactOutlet(label: string): string {
  return label
    .replace(/^OCD\s*-\s*/i, "")
    .replace(/^IHM\s*-\s*/i, "")
    .replace(/^IFM\s*-\s*/i, "")
    .replace(/\s*-\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getOutletBrand(label: string): string {
  const normalized = compactOutlet(label).toUpperCase();

  if (normalized.includes("SUKIYA")) return "Sukiya";
  if (normalized.includes("SABOTEN")) return "Saboten";
  if (normalized.includes("KATSUAN")) return "Katsuan";
  if (normalized.includes("CHIN CHIN")) return "Chin Chin";
  if (normalized.includes("KEISUKE")) return "Keisuke";
  if (normalized.includes("KPO")) return "KPO";

  return "Other";
}

function getWorkerSearchText(row: QuickLoadWorkerWeekRow): string {
  return [
    row.worker.id,
    row.worker.name,
    row.worker.label,
    row.worker.workerType,
  ]
    .join(" ")
    .toLowerCase();
}

function getWorkerTypeText(row: QuickLoadWorkerWeekRow): string {
  return [row.worker.workerType, row.worker.label].join(" ").toLowerCase();
}

function matchesWorkerType(
  row: QuickLoadWorkerWeekRow,
  filters: RuntimeFilter[],
): boolean {
  if (filters.length === 0) return true;

  const text = getWorkerTypeText(row);

  return filters.some((filter) => {
    if (filter === "pt") {
      return (
        text.includes("pt") ||
        text.includes("part") ||
        text.includes("part_time") ||
        text.includes("part-time")
      );
    }

    if (filter === "ft") {
      return (
        text.includes("ft") ||
        text.includes("full") ||
        text.includes("full_time") ||
        text.includes("full-time")
      );
    }

    return text.includes("floater");
  });
}

function getShiftOutletLabel(shift: QuickLoadShift): string {
  return shift.outletName || shift.outletId || shift.shift || "";
}

function getOutletOptions(rows: QuickLoadWorkerWeekRow[]): string[] {
  const set = new Set<string>();

  for (const row of rows) {
    for (const day of row.days) {
      for (const shift of day.shifts) {
        if (!shift.isOff && shift.shift.toUpperCase() !== "SCHOOL") {
          const label = getShiftOutletLabel(shift);
          if (label) set.add(label);
        }
      }
    }
  }

  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export default function SchedulerMobileRuntimeView({
  tenantId,
  rows,
  startDate,
}: Props) {
  const { t } = useI18n();

  const [search, setSearch] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [openPanel, setOpenPanel] = useState<FilterPanel>(null);
  const [selectedTypes, setSelectedTypes] = useState<RuntimeFilter[]>([]);
  const [selectedWorkers, setSelectedWorkers] = useState<string[]>([]);
  const [selectedOutlets, setSelectedOutlets] = useState<string[]>([]);
  const [selectedBrand, setSelectedBrand] = useState("All");

  const filteredRows = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    const nextRows = rows.filter((row) => {
      const matchesSearch = keyword
        ? getWorkerSearchText(row).includes(keyword)
        : true;

      const matchesWorker =
        selectedWorkers.length === 0 || selectedWorkers.includes(row.worker.id);

      return (
        matchesSearch && matchesWorker && matchesWorkerType(row, selectedTypes)
      );
    });

    return nextRows;
  }, [rows, search, selectedTypes, selectedWorkers]);

  const workerOptions = useMemo(() => {
    return rows
      .map((row) => ({
        value: row.worker.id,
        label: row.worker.name || row.worker.id,
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [rows]);

  const outletOptions = useMemo(() => getOutletOptions(rows), [rows]);

  const brandOptions = useMemo(() => {
    return ["All", ...new Set(outletOptions.map(getOutletBrand))];
  }, [outletOptions]);

  const visibleOutletOptions = useMemo(() => {
    if (selectedBrand === "All") return outletOptions;

    return outletOptions.filter(
      (outlet) => getOutletBrand(outlet) === selectedBrand,
    );
  }, [outletOptions, selectedBrand]);

  const typeOptions: { value: RuntimeFilter; label: string }[] = [
    { value: "pt", label: t("scheduler.runtime.filters.pt") },
    { value: "ft", label: t("scheduler.runtime.filters.ft") },
    { value: "floater", label: t("scheduler.runtime.filters.floater") },
  ];

  function toggleType(value: RuntimeFilter): void {
    setSelectedTypes((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value],
    );
  }

  function toggleWorker(value: string): void {
    setSelectedWorkers((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value],
    );
  }

  function toggleOutlet(value: string): void {
    setSelectedOutlets((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value],
    );
  }

  function clearAll(): void {
    setSearch("");
    setSelectedTypes([]);
    setSelectedWorkers([]);
    setSelectedOutlets([]);
    setSelectedBrand("All");
    setOpenPanel(null);
  }

  const hasFilter =
    search.trim() ||
    selectedTypes.length > 0 ||
    selectedWorkers.length > 0 ||
    selectedOutlets.length > 0;

  return (
    <div className="flex min-h-screen flex-col bg-slate-100">
      <div className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-2 py-2 shadow-sm backdrop-blur">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-600">
              {t("scheduler.runtime.liveRuntime")}
            </div>
            <div className="truncate text-base font-extrabold leading-tight text-slate-950">
              {t("scheduler.runtime.title")}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFilters((value) => !value)}
              className="rounded-full border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold text-slate-600"
            >
              {showFilters ? "Hide" : "Filter"}
            </button>
            {hasFilter ? (
              <button
                type="button"
                onClick={clearAll}
                className="rounded-full border border-red-200 bg-red-50 px-2 py-1 text-[10px] font-bold text-red-600"
              >
                {t("scheduler.runtime.clear")}
              </button>
            ) : null}

            <div className="shrink-0 rounded-full bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-700">
              {filteredRows.length}/{rows.length}
            </div>
          </div>
        </div>

        <div className="mt-2">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("scheduler.runtime.searchWorker")}
            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-[16px] shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
          />
        </div>
        {showFilters ? (
          <>
            <div className="mt-2 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() =>
                  setOpenPanel(openPanel === "outlet" ? null : "outlet")
                }
                className="rounded-2xl border border-slate-200 bg-white px-2.5 py-2.5 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
              >
                <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                  {t("scheduler.runtime.filterLabels.outlet")}
                </div>
                <div className="mt-1 truncate text-xs font-extrabold text-slate-950">
                  {selectedOutlets.length === 0
                    ? t("scheduler.runtime.filters.all")
                    : `${selectedOutlets.length} ${t("scheduler.runtime.selected")}`}
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  setOpenPanel(openPanel === "type" ? null : "type")
                }
                className="rounded-2xl border border-slate-200 bg-white px-2.5 py-2.5 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
              >
                <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                  {t("scheduler.runtime.filterLabels.type")}
                </div>
                <div className="mt-1 truncate text-xs font-extrabold text-slate-950">
                  {selectedTypes.length === 0
                    ? t("scheduler.runtime.filters.all")
                    : `${selectedTypes.length} ${t("scheduler.runtime.selected")}`}
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  setOpenPanel(openPanel === "workers" ? null : "workers")
                }
                className="rounded-2xl border border-slate-200 bg-white px-2.5 py-2.5 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
              >
                <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                  {t("scheduler.runtime.filterLabels.workers")}
                </div>
                <div className="mt-1 truncate text-xs font-extrabold text-slate-950">
                  {selectedWorkers.length === 0
                    ? t("scheduler.runtime.filters.all")
                    : `${selectedWorkers.length} ${t("scheduler.runtime.selected")}`}
                </div>
              </button>
            </div>

            {hasFilter ? (
              <div className="mt-2 flex gap-1 overflow-x-auto pb-1">
                {selectedTypes.map((type) => (
                  <div
                    key={type}
                    className="shrink-0 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700"
                  >
                    {type.toUpperCase()}
                  </div>
                ))}

                {selectedOutlets.slice(0, 3).map((outlet) => (
                  <div
                    key={outlet}
                    className="shrink-0 rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-700"
                  >
                    {compactOutlet(outlet)}
                  </div>
                ))}

                {selectedWorkers.slice(0, 3).map((workerId) => (
                  <div
                    key={workerId}
                    className="shrink-0 rounded-full bg-blue-50 px-2 py-1 text-[10px] font-bold text-blue-700"
                  >
                    {workerOptions.find((item) => item.value === workerId)
                      ?.label || workerId}
                  </div>
                ))}
              </div>
            ) : null}

            {openPanel === "outlet" ? (
              <div className="mt-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
                <div className="flex gap-1 overflow-x-auto pb-1">
                  {brandOptions.map((brand) => (
                    <button
                      key={brand}
                      type="button"
                      onClick={() => {
                        setSelectedBrand(brand);
                        setSelectedOutlets([]);
                      }}
                      className={[
                        "whitespace-nowrap rounded-full border px-3 py-1 text-[11px] font-bold",
                        selectedBrand === brand
                          ? "border-emerald-500 bg-emerald-500 text-white"
                          : "border-slate-200 bg-white text-slate-700",
                      ].join(" ")}
                    >
                      {brand}
                    </button>
                  ))}
                </div>

                <div className="mt-2 max-h-44 overflow-y-auto">
                  {visibleOutletOptions.map((outlet) => (
                    <button
                      key={outlet}
                      type="button"
                      onClick={() => toggleOutlet(outlet)}
                      className="flex w-full items-center justify-between border-b border-slate-100 px-2 py-2 text-left text-xs font-bold text-slate-800 last:border-b-0"
                    >
                      <span className="min-w-0 truncate">
                        {compactOutlet(outlet)}
                      </span>
                      <span
                        className={
                          selectedOutlets.includes(outlet)
                            ? "text-emerald-600"
                            : "text-slate-300"
                        }
                      >
                        ✓
                      </span>
                    </button>
                  ))}
                </div>

                {selectedOutlets.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setSelectedOutlets([])}
                    className="mt-2 w-full rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-600"
                  >
                    {t("scheduler.runtime.clear")}
                  </button>
                ) : null}
              </div>
            ) : null}

            {openPanel === "type" ? (
              <div className="mt-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
                <div className="grid grid-cols-3 gap-2">
                  {typeOptions.map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => toggleType(item.value)}
                      className={[
                        "rounded-xl border px-3 py-2 text-xs font-bold",
                        selectedTypes.includes(item.value)
                          ? "border-emerald-500 bg-emerald-500 text-white"
                          : "border-slate-200 bg-white text-slate-700",
                      ].join(" ")}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                {selectedTypes.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setSelectedTypes([])}
                    className="mt-2 w-full rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-600"
                  >
                    {t("scheduler.runtime.clear")}
                  </button>
                ) : null}
              </div>
            ) : null}

            {openPanel === "workers" ? (
              <div className="mt-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
                <div className="max-h-44 overflow-y-auto">
                  {workerOptions
                    .filter((worker) =>
                      search.trim()
                        ? worker.label
                            .toLowerCase()
                            .includes(search.toLowerCase())
                        : true,
                    )
                    .slice(0, 40)
                    .map((worker) => (
                      <button
                        key={worker.value}
                        type="button"
                        onClick={() => toggleWorker(worker.value)}
                        className="flex w-full items-center justify-between border-b border-slate-100 px-2 py-2 text-left text-xs font-bold text-slate-800 last:border-b-0"
                      >
                        <span className="min-w-0 truncate">{worker.label}</span>

                        <span
                          className={
                            selectedWorkers.includes(worker.value)
                              ? "text-emerald-600"
                              : "text-slate-300"
                          }
                        >
                          ✓
                        </span>
                      </button>
                    ))}
                </div>

                {selectedWorkers.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setSelectedWorkers([])}
                    className="mt-2 w-full rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-600"
                  >
                    {t("scheduler.runtime.clear")}
                  </button>
                ) : null}
              </div>
            ) : null}
          </>
        ) : null}
      </div>

      {filteredRows.length === 0 ? (
        <div className="mx-2 mt-2 rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
          {t("scheduler.runtime.noWorkersFound")}
        </div>
      ) : (
        <RuntimeWorkerWeekMatrix
          tenantId={tenantId}
          rows={filteredRows}
          startDate={startDate}
          selectedOutlets={selectedOutlets}
        />
      )}
    </div>
  );
}
