import type {
  OutletCoverageRequirement,
  OperatingDayCode,
} from "./outletMdmTypes";
import {
  GENDER_REQUIREMENT_OPTIONS,
  OUTLET_SKILL_OPTIONS,
} from "./outletMdmOptions";

type Props = {
  rows?: OutletCoverageRequirement[];
  t: (key: string) => string;
  sectionCardClassName: string;
  onChange?: (rows: OutletCoverageRequirement[]) => void;
};

const dayOptions: OperatingDayCode[] = [
  "MON",
  "TUE",
  "WED",
  "THU",
  "FRI",
  "SAT",
  "SUN",
  "PH",
  "EPH",
];

type DayCode = (typeof dayOptions)[number];

function buildCoverageId(row: OutletCoverageRequirement): string {
  const skill = row.required_skill?.trim() || "GEN";
  const days = row.operating_days?.length
    ? row.operating_days.join("_")
    : "ALL";
  const start = row.operating_start_time.replace(":", "") || "0000";
  const end = row.operating_end_time.replace(":", "") || "0000";

  return `${skill}_${days}_${start}_${end}`;
}

function createEmptyRow(): OutletCoverageRequirement {
  return {
    coverage_id: `NEW_${Date.now()}`,
    operating_start_time: "11:00",
    operating_end_time: "23:00",
    operating_days: ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"],
    required_skill: "DW",
    required_workers: "dish washing & cleaning",
    gender_requirement: "ANY",
    record_status: "ACTIVE",
  };
}

export function OutletCoverageRequirementsSection({
  rows = [],
  t,
  sectionCardClassName,
  onChange,
}: Props) {
  const editable = Boolean(onChange);

  function updateRow(
    index: number,
    patch: Partial<OutletCoverageRequirement>
  ): void {
    if (!onChange) return;

    const nextRows = rows.map((row, rowIndex) => {
      if (rowIndex !== index) return row;

      const nextRow = {
        ...row,
        ...patch,
      };

      return {
        ...nextRow,
        coverage_id: buildCoverageId(nextRow),
      };
    });

    onChange(nextRows);
  }

  function toggleDay(index: number, day: DayCode): void {
    const row = rows[index];
    if (!row) return;

    const currentDays = row.operating_days ?? [];
    const nextDays = currentDays.includes(day)
      ? currentDays.filter((item) => item !== day)
      : [...currentDays, day];

    updateRow(index, { operating_days: nextDays });
  }

  function addRow(): void {
    if (!onChange) return;
    onChange([...rows, createEmptyRow()]);
  }

  function removeRow(index: number): void {
    if (!onChange) return;
    onChange(rows.filter((_, rowIndex) => rowIndex !== index));
  }

  return (
    <section className={sectionCardClassName}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {t("scheduler.mdm.outlets.sections.coverage")}
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {t("scheduler.mdm.outlets.sections.coverageSubtitle")}
          </p>
        </div>

        {editable ? (
          <button
            type="button"
            onClick={addRow}
            className="shrink-0 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300"
          >
            + {t("scheduler.mdm.outlets.coverage.add")}
          </button>
        ) : null}
      </div>

      {rows.length > 0 ? (
        <div className="space-y-2">
          {rows.map((row, index) => (
            <div
              key={row.coverage_id || index}
              className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-3">
                  <div className="grid gap-3 xl:grid-cols-[280px_1fr_1.3fr]">
                    <div>
                      <div className="mb-1 text-[10px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Time
                      </div>

                      <div className="flex items-center gap-1.5">
                        <input
                          type="time"
                          value={row.operating_start_time}
                          onChange={(event) =>
                            updateRow(index, {
                              operating_start_time: event.target.value,
                            })
                          }
                          className="h-8 w-[122px] rounded-xl border border-slate-200 bg-white px-2 text-xs outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                        />

                        <span className="shrink-0 text-xs text-slate-400">
                          →
                        </span>

                        <input
                          type="time"
                          value={row.operating_end_time}
                          onChange={(event) =>
                            updateRow(index, {
                              operating_end_time: event.target.value,
                            })
                          }
                          className="h-8 w-[122px] rounded-xl border border-slate-200 bg-white px-2 text-xs outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 text-[10px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {t("scheduler.mdm.outlets.coverage.skill")}
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {OUTLET_SKILL_OPTIONS.map((option) => (
                          <button
                            key={option.code}
                            type="button"
                            title={`${option.code} · ${t(option.labelKey)}`}
                            onClick={() =>
                              updateRow(index, {
                                required_skill: option.code,
                              })
                            }
                            className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold transition ${
                              row.required_skill === option.code
                                ? "border-violet-300 bg-violet-50 text-violet-700 dark:border-violet-900/60 dark:bg-violet-950/40 dark:text-violet-300"
                                : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400"
                            }`}
                          >
                            {option.code}
                          </button>
                        ))}

                        <input
                          value={row.required_skill}
                          onChange={(event) =>
                            updateRow(index, {
                              required_skill: event.target.value.toUpperCase(),
                            })
                          }
                          placeholder="Skill"
                          className="h-7 w-[140px] rounded-full border border-slate-200 bg-white px-3 text-[11px] outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 text-[10px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {t("scheduler.mdm.outlets.coverage.days")}
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {dayOptions.map((day) => {
                          const active = row.operating_days.includes(day);

                          return (
                            <button
                              key={day}
                              type="button"
                              onClick={() => toggleDay(index, day)}
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold transition ${
                                active
                                  ? "border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300"
                                  : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400"
                              }`}
                            >
                              {day}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_140px]">
                    <label>
                      <div className="mb-1 text-[10px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {t("scheduler.mdm.outlets.coverage.requiredWorkers")}
                      </div>

                      <input
                        value={row.required_workers}
                        onChange={(event) =>
                          updateRow(index, {
                            required_workers: event.target.value,
                          })
                        }
                        placeholder="Required workers / notes"
                        className="h-8 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                    </label>

                    <label>
                      <div className="mb-1 text-[10px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {t("scheduler.mdm.outlets.coverage.gender")}
                      </div>

                      <select
                        value={row.gender_requirement}
                        onChange={(event) =>
                          updateRow(index, {
                            gender_requirement: event.target.value,
                          })
                        }
                        className="h-8 w-[140px] rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      >
                        {GENDER_REQUIREMENT_OPTIONS.map((option) => (
                          <option key={option.code} value={option.code}>
                            {t(option.labelKey)}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>

                {editable ? (
                  <button
                    type="button"
                    onClick={() => removeRow(index)}
                    className="h-8 w-8 shrink-0 rounded-full border border-rose-200 bg-white text-sm font-semibold text-rose-500 transition hover:bg-rose-50 dark:border-rose-900/60 dark:bg-slate-950 dark:text-rose-300"
                    title={t("scheduler.mdm.outlets.coverage.remove")}
                  >
                    ×
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          <p className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
            {t("scheduler.mdm.outlets.coverage.notConfigured")}
          </p>

          {editable ? (
            <button
              type="button"
              onClick={addRow}
              className="h-11 rounded-2xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-500"
            >
              + {t("scheduler.mdm.outlets.coverage.add")}
            </button>
          ) : null}
        </div>
      )}
    </section>
  );
}