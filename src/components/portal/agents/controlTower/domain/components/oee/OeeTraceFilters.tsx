import type { ReactNode } from "react";

type Props = {
  dateFrom: string;
  dateTo: string;
  searchValue: string;
  searchLabel: string;
  searchPlaceholder: string;
  onDateFromChange: (value: string) => void;
  onDateToChange: (value: string) => void;
  onSearchValueChange: (value: string) => void;
  onClear: () => void;
  helpAction?: ReactNode;
  t: (key: string) => string;
};

export function OeeTraceFilters({
  dateFrom,
  dateTo,
  searchValue,
  searchLabel,
  searchPlaceholder,
  onDateFromChange,
  onDateToChange,
  onSearchValueChange,
  onClear,
  helpAction,
  t,
}: Props) {
  return (
    <section className="mb-3 rounded-[18px] border border-blue-100 bg-white/95 p-3 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="text-[12px] font-black text-slate-900">
          {t("controlTower.traceFilters")}
        </div>

        {helpAction ? <div className="shrink-0">{helpAction}</div> : null}
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <label className="block">
          <div className="mb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
            {t("controlTower.dateFrom")}
          </div>
          <input
            type="date"
            value={dateFrom}
            onChange={(event) => onDateFromChange(event.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100"
          />
        </label>

        <label className="block">
          <div className="mb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
            {t("controlTower.dateTo")}
          </div>
          <input
            type="date"
            value={dateTo}
            onChange={(event) => onDateToChange(event.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100"
          />
        </label>

        <label className="block">
          <div className="mb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
            {searchLabel}
          </div>
          <input
            type="search"
            value={searchValue}
            onChange={(event) => onSearchValueChange(event.target.value)}
            placeholder={searchPlaceholder}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100"
          />
        </label>
      </div>

      <div className="mt-3 flex justify-end">
        <button
          type="button"
          onClick={onClear}
          className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
        >
          {t("controlTower.clearFilters")}
        </button>
      </div>
    </section>
  );
}
