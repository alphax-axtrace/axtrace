"use client";

import { useMemo } from "react";
import { useI18n } from "@/i18n/LanguageProvider";

import type { QuickLoadShift } from "@/components/scheduler/quickload/types";

type Props = {
  slots: QuickLoadShift[];
};

type StaffingGroup = {
  outletId: string;
  outletLabel: string;
  date: string;
  shiftLabel: string;
  start: string;
  end: string;
  requiredWorkers: number;
  assignedWorkers: number;
  missingWorkers: number;
  assignedSlots: QuickLoadShift[];
};

function getWorkerNameFromSlot(
  slot: QuickLoadShift
): string {
  return (
    slot.workerName ||
    slot.workerId ||
    ""
  ).trim();
}

function buildQuickLoadStaffingGroups(
  slots: QuickLoadShift[]
): StaffingGroup[] {
  const map = new Map<
    string,
    StaffingGroup
  >();

  for (const slot of slots) {
    if (slot.isOff) {
      continue;
    }

    const key = [
      slot.outletId,
      slot.date,
      slot.shift,
      slot.start,
      slot.end,
    ].join("#");

    const existing =
      map.get(key);

    if (existing) {
      existing.assignedWorkers += 1;

      existing.assignedSlots.push(
        slot
      );

      existing.missingWorkers =
        Math.max(
          existing.requiredWorkers -
            existing.assignedWorkers,
          0
        );

      continue;
    }

    map.set(key, {
      outletId:
        slot.outletId,

      outletLabel:
        slot.outletName ||
        slot.outletId,

      date: slot.date,

      shiftLabel:
        slot.shift,

      start: slot.start,

      end: slot.end,

      requiredWorkers: 1,

      assignedWorkers: 1,

      missingWorkers: 0,

      assignedSlots: [
        slot,
      ],
    });
  }

  return Array.from(
    map.values()
  );
}

export default function RuntimeStaffingView({
  slots,
}: Props) {
  const { t } =
    useI18n();

  const outletGroups =
    useMemo(() => {
      return buildQuickLoadStaffingGroups(
        slots
      );
    }, [slots]);

  const openGapGroups =
    useMemo(() => {
      return outletGroups.filter(
        (group) =>
          group.missingWorkers >
          0
      );
    }, [outletGroups]);

  return (
    <div className="flex flex-col gap-3 px-4 py-4">
      {openGapGroups.length ===
      0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          {t(
            "scheduler.runtime.noOpenGaps"
          )}
        </div>
      ) : null}

      {openGapGroups.map(
        (group) => (
          <div
            key={`${group.outletId}-${group.date}-${group.shiftLabel}-${group.start}-${group.end}`}
            className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-lg font-bold text-slate-900">
                  {group.outletLabel ||
                    t(
                      "scheduler.runtime.unknownOutlet"
                    )}
                </div>

                <div className="mt-1 text-sm font-semibold text-slate-700">
                  {group.shiftLabel ||
                    t(
                      "scheduler.runtime.unknownShift"
                    )}
                </div>

                <div className="mt-1 text-xs text-slate-500">
                  {group.date}

                  {group.start ||
                  group.end
                    ? ` • ${group.start} → ${group.end}`
                    : ""}
                </div>
              </div>

              <div className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700">
                {
                  group.missingWorkers
                }{" "}
                {t(
                  "scheduler.runtime.need"
                )}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-4 gap-2">
              <div className="rounded-2xl bg-slate-100 p-3 text-center">
                <div className="text-lg font-bold text-slate-900">
                  {
                    group.requiredWorkers
                  }
                </div>

                <div className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  {t(
                    "scheduler.runtime.required"
                  )}
                </div>
              </div>

              <div className="rounded-2xl bg-slate-100 p-3 text-center">
                <div className="text-lg font-bold text-slate-900">
                  {
                    group.assignedWorkers
                  }
                </div>

                <div className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  {t(
                    "scheduler.runtime.assigned"
                  )}
                </div>
              </div>

              <div className="rounded-2xl bg-emerald-50 p-3 text-center">
                <div className="text-lg font-bold text-emerald-700">
                  {
                    group.assignedWorkers
                  }
                </div>

                <div className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                  {t(
                    "scheduler.runtime.filled"
                  )}
                </div>
              </div>

              <div className="rounded-2xl bg-red-50 p-3 text-center">
                <div className="text-lg font-bold text-red-700">
                  {
                    group.missingWorkers
                  }
                </div>

                <div className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-red-700">
                  {t(
                    "scheduler.runtime.openGaps"
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                {t(
                  "scheduler.runtime.assigned"
                )}
              </div>

              <div className="flex flex-col gap-2">
                {group.assignedSlots
                  .length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-500">
                    {t(
                      "scheduler.runtime.noAssignedWorkers"
                    )}
                  </div>
                ) : null}

                {group.assignedSlots.map(
                  (slot) => {
                    const workerName =
                      getWorkerNameFromSlot(
                        slot
                      );

                    return (
                      <div
                        key={
                          slot.id
                        }
                        className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-800"
                      >
                        {workerName ||
                          t(
                            "scheduler.runtime.unknownWorker"
                          )}
                      </div>
                    );
                  }
                )}
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-2 text-xs font-bold uppercase tracking-wide text-red-500">
                {t(
                  "scheduler.runtime.needToFill"
                )}
              </div>

              <div className="rounded-2xl border border-dashed border-red-200 bg-red-50 px-3 py-3 text-center text-sm font-semibold text-red-700">
                {
                  group.missingWorkers
                }{" "}
                {t(
                  "scheduler.runtime.openings"
                )}
              </div>
            </div>
          </div>
        )
      )}
    </div>
  );
}