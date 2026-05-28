"use client";

/* ======================================================================
   src/components/scheduler/master-data/workers/WorkerFixedAssignmentSection.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Fixed Assignment editor section for worker master data.

   This component provides:
   - fixed outlet assignment rows
   - outlet requirement shift selection
   - working day toggle selection
   - assignment source selection
   - outlet requirement time preview
   - add / remove fixed assignment support

   DESIGN PRINCIPLES
   ----------------------------------------------------------------------
   - UI-only section
   - no scheduler engine changes
   - additive-only
   - keep worker master data as source of edit state
   - dedupe display rows by stable business shift key
   - avoid rendering duplicate requirement shifts with different ids

   CHANGELOG
   ----------------------------------------------------------------------
   2026-05-28
   - FIX: remove duplicated shift pills in Fixed Assignment shift renderer
   - CHANGE: dedupe selected outlet shifts before render using getShiftKey()
   - CHANGE: align rendered shift identity with business shift key
   - RESULT: prevent duplicate shift display when same shift exists with different id / requirementId
   ====================================================================== */

import type { ReactNode } from "react";

import { useI18n } from "@/i18n/LanguageProvider";

import type {
  AssignmentDay,
  FixedAssignmentSlot,
  FixedAssignmentSource,
} from "./workerFixedAssignmentTypes";

import type { WorkerFormState } from "./WorkerFormModal";

type WorkerOutletShiftOption = {
  id?: string;
  requirementId?: string;
  startTime: string;
  endTime: string;
  skill?: string;
  label?: string;
};

type WorkerOutletOption = {
  id: string;
  label: string;
  shifts?: WorkerOutletShiftOption[];
};

type Props = {
  form: WorkerFormState;
  isSaving?: boolean;
  outletOptions?: WorkerOutletOption[];
  onChange: <K extends keyof WorkerFormState>(
    key: K,
    value: WorkerFormState[K]
  ) => void;
};

const dayOptions: AssignmentDay[] = [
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

const inputClassName =
  "h-8 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:disabled:bg-slate-900";

const timeInputClassName =
  "h-8 w-[122px] rounded-xl border border-slate-200 bg-white px-2 text-xs outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:disabled:bg-slate-900";

function SectionHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="mb-3 flex items-start justify-between gap-3">
      <div>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {title}
        </h3>

        {subtitle ? (
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {subtitle}
          </p>
        ) : null}
      </div>
    </div>
  );
}

function FieldLabel({ children }: { children: ReactNode }) {
  return (
    <div className="mb-1 text-[10px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
      {children}
    </div>
  );
}

function createEmptySlot(): FixedAssignmentSlot {
  return {
    locationId: "",
    locationLabel: "",
    assignmentSource: "OUTLET_REQUIREMENT",
    requirementId: "",
    startTime: "11:00",
    endTime: "23:00",
    days: ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"],
    skill: "DW",
  };
}

function getShiftKey(shift: WorkerOutletShiftOption): string {
  return [shift.startTime, shift.endTime, shift.skill ?? ""].join("|");
}

function getRequirementId(shift: WorkerOutletShiftOption): string {
  return shift.requirementId ?? shift.id ?? getShiftKey(shift);
}

export function WorkerFixedAssignmentSection({
  form,
  isSaving = false,
  outletOptions = [],
  onChange,
}: Props) {
  const { t } = useI18n();

  function updateSlot(
    index: number,
    patch: Partial<FixedAssignmentSlot>
  ): void {
    const nextSlots = form.fixedAssignmentSlots.map((slot, slotIndex) =>
      slotIndex === index
        ? {
          ...slot,
          ...patch,
        }
        : slot
    );

    onChange("fixedAssignmentSlots", nextSlots);
  }

  function addSlot(): void {
    onChange("fixedAssignmentSlots", [
      ...form.fixedAssignmentSlots,
      createEmptySlot(),
    ]);
  }

  function removeSlot(index: number): void {
    onChange(
      "fixedAssignmentSlots",
      form.fixedAssignmentSlots.filter((_, slotIndex) => slotIndex !== index)
    );
  }

  function toggleDay(index: number, day: AssignmentDay): void {
    const slot = form.fixedAssignmentSlots[index];

    if (!slot) return;

    const currentDays = slot.days ?? [];

    const nextDays = currentDays.includes(day)
      ? currentDays.filter((item) => item !== day)
      : [...currentDays, day];

    updateSlot(index, {
      days: nextDays,
    });
  }

  return (
    <section className="rounded-2xl border border-slate-200/70 bg-white p-3 shadow-[0_8px_24px_rgba(15,23,42,0.05)] dark:border-slate-800 dark:bg-slate-950 sm:p-4">
      <SectionHeader
        title={t("scheduler.masterData.workers.form.fixedAssignments.title")}
        subtitle={t(
          "scheduler.masterData.workers.form.fixedAssignments.subtitle"
        )}
      />

      <div className="mb-3 flex items-center justify-end">
        <button
          type="button"
          disabled={isSaving}
          onClick={addSlot}
          className="shrink-0 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300"
        >
          + {t("scheduler.masterData.workers.form.fixedAssignments.add")}
        </button>
      </div>

      {form.fixedAssignmentSlots.length > 0 ? (
        <div className="space-y-2">
          {form.fixedAssignmentSlots.map((slot, index) => {
            const selectedOutlet = outletOptions.find(
              (option) => option.id === slot.locationId
            );

            const selectedOutletShifts = selectedOutlet?.shifts ?? [];
            const dedupedSelectedOutletShifts = Array.from(
              new Map(
                selectedOutletShifts.map((shift) => [getShiftKey(shift), shift])
              ).values()
            );
            const preferredLocationIds = [
              form.preferredLocation,
              ...(form.preferredLocationsInput || "")
                .split(",")
                .map((item) => item.trim()),
            ].filter(Boolean);

            const sortedOutletOptions = [...outletOptions].sort(
              (a, b) => {
                const aPreferred =
                  preferredLocationIds.includes(a.id);

                const bPreferred =
                  preferredLocationIds.includes(b.id);

                if (aPreferred && !bPreferred) return -1;
                if (!aPreferred && bPreferred) return 1;

                return a.label.localeCompare(b.label);
              }
            );
            const assignmentSource: FixedAssignmentSource =
              slot.assignmentSource ?? "OUTLET_REQUIREMENT";

            const manualDisabled =
              isSaving || assignmentSource === "OUTLET_REQUIREMENT";

            return (
              <div
                key={`${slot.locationId}-${slot.days.join("_")}-${index}`}
                className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="grid gap-3 xl:grid-cols-[220px_180px_1fr]">
                      <div>
                        <FieldLabel>
                          {t(
                            "scheduler.masterData.workers.form.fixedAssignments.fields.outlet"
                          )}
                        </FieldLabel>

                        <select
                          value={slot.locationId}
                          disabled={isSaving}
                          onChange={(event) => {
                            const nextOutlet = outletOptions.find(
                              (option) => option.id === event.target.value
                            );

                            updateSlot(index, {
                              locationId: event.target.value,
                              locationLabel: nextOutlet?.label ?? "",
                              assignmentSource: "OUTLET_REQUIREMENT",
                              requirementId: "",
                              startTime: "11:00",
                              endTime: "23:00",
                              skill: "",
                            });
                          }}
                          className={inputClassName}
                        >
                          <option value="">
                            {t(
                              "scheduler.masterData.workers.form.fixedAssignments.placeholders.outlet"
                            )}
                          </option>

                          {sortedOutletOptions.map((option) => (
                            <option key={option.id} value={option.id}>
                              {preferredLocationIds.includes(option.id)
                                ? `★ ${option.label}`
                                : option.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <FieldLabel>Source</FieldLabel>

                        <select
                          value={assignmentSource}
                          disabled={isSaving}
                          onChange={(event) => {
                            const nextSource = event.target
                              .value as FixedAssignmentSource;

                            updateSlot(index, {
                              assignmentSource: nextSource,
                              requirementId:
                                nextSource === "MANUAL"
                                  ? ""
                                  : slot.requirementId ?? "",
                            });
                          }}
                          className={inputClassName}
                        >
                          <option value="OUTLET_REQUIREMENT">
                            Outlet requirement
                          </option>
                          <option value="MANUAL">Manual</option>
                        </select>
                      </div>

                      <div>
                        <FieldLabel>
                          {t(
                            "scheduler.masterData.workers.form.fixedAssignments.fields.shift"
                          )}
                        </FieldLabel>

                        {dedupedSelectedOutletShifts.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {dedupedSelectedOutletShifts.map((shift) => {
                              const requirementId = getRequirementId(shift);

                              const active =
                                assignmentSource === "OUTLET_REQUIREMENT" &&
                                (slot.requirementId === requirementId ||
                                  (!slot.requirementId &&
                                    slot.startTime === shift.startTime &&
                                    slot.endTime === shift.endTime &&
                                    (slot.skill ?? "") ===
                                    (shift.skill ?? "")));

                              return (
                                <button
                                  key={getShiftKey(shift)}
                                  type="button"
                                  disabled={isSaving}
                                  onClick={() =>
                                    updateSlot(index, {
                                      assignmentSource: "OUTLET_REQUIREMENT",
                                      requirementId,
                                      startTime: shift.startTime,
                                      endTime: shift.endTime,
                                      skill: shift.skill ?? "",
                                      days:
                                        slot.days && slot.days.length > 0
                                          ? slot.days
                                          : ["MON", "TUE", "WED", "THU", "FRI"],
                                    })
                                  }
                                  className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${active
                                    ? "border-violet-300 bg-violet-50 text-violet-700 dark:border-violet-900/60 dark:bg-violet-950/40 dark:text-violet-300"
                                    : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400"
                                    }`}
                                >
                                  {shift.label ||
                                    `${shift.startTime} - ${shift.endTime}${shift.skill ? ` · ${shift.skill}` : ""
                                    }`}
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
                            No outlet requirement found. Use Manual if needed.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid gap-3 xl:grid-cols-[1fr_280px]">
                      <div>
                        <FieldLabel>
                          {t(
                            "scheduler.masterData.workers.form.fixedAssignments.fields.day"
                          )}
                        </FieldLabel>

                        <div className="flex flex-wrap gap-1">
                          {dayOptions.map((day) => {
                            const active = slot.days.includes(day);

                            return (
                              <button
                                key={day}
                                type="button"
                                disabled={isSaving}
                                onClick={() => toggleDay(index, day)}
                                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${active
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

                      <div>
                        <FieldLabel>
                          {assignmentSource === "OUTLET_REQUIREMENT"
                            ? "Time from outlet requirement"
                            : t(
                              "scheduler.masterData.workers.form.fixedAssignments.fields.manualTime"
                            )}
                        </FieldLabel>

                        <div className="flex items-center gap-1.5">
                          <input
                            type="time"
                            value={slot.startTime}
                            disabled={manualDisabled}
                            onChange={(event) =>
                              updateSlot(index, {
                                startTime: event.target.value,
                              })
                            }
                            className={timeInputClassName}
                          />

                          <span className="shrink-0 text-xs text-slate-400">
                            →
                          </span>

                          <input
                            type="time"
                            value={slot.endTime}
                            disabled={manualDisabled}
                            onChange={(event) =>
                              updateSlot(index, {
                                endTime: event.target.value,
                              })
                            }
                            className={timeInputClassName}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => removeSlot(index)}
                    className="h-8 w-8 shrink-0 rounded-full border border-rose-200 bg-white text-sm font-semibold text-rose-500 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-rose-900/60 dark:bg-slate-950 dark:text-rose-300"
                    title={t(
                      "scheduler.masterData.workers.form.fixedAssignments.remove"
                    )}
                  >
                    ×
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          <p className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
            {t("scheduler.masterData.workers.form.fixedAssignments.empty")}
          </p>

          <button
            type="button"
            disabled={isSaving}
            onClick={addSlot}
            className="h-10 rounded-2xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            + {t("scheduler.masterData.workers.form.fixedAssignments.add")}
          </button>
        </div>
      )}
    </section>
  );
}