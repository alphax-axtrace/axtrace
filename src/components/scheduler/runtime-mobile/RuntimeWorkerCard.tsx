"use client";
import { useEffect,useMemo,useState } from "react";
import { useI18n } from "@/i18n/LanguageProvider";
import type { JobSlot } from "@/components/scheduler/types";
import type { QuickLoadShift } from "@/components/scheduler/quickload/types";
import { getQuickLoadShiftColorClass } from "@/components/scheduler/quickload/quickLoadShiftColorConfig";
import type { RuntimeWorkerWeek } from "@/lib/scheduler/runtime/runtimeTypes";
import {
  getSlotResponseState,
  getString,
  isOffSlot,
  isSchoolSlot,
} from "@/lib/scheduler/runtime/runtimeUtils";

type Props = {
  item: RuntimeWorkerWeek;
  startDate: string;
};

type DayCell = {
  dayLabel: string;
  dateLabel: string;
  dateKey: string;
  isToday: boolean;
  slots: JobSlot[];
};

const DAY_NAMES = [
  "SUN",
  "MON",
  "TUE",
  "WED",
  "THU",
  "FRI",
  "SAT",
] as const;

function getSlotDate(slot: JobSlot): string {
  const record =
    slot as unknown as Record<
      string,
      unknown
    >;

  return (
    getString(record["date"]) ||
    getString(
      record["schedule_date"]
    ) ||
    getString(
      record["shift_date"]
    ) ||
    getString(record["slot_date"]) ||
    ""
  ).trim();
}

function getSlotStart(slot: JobSlot): string {
  const record =
    slot as unknown as Record<
      string,
      unknown
    >;

  return getString(
    record["start"]
  ).trim();
}

function getSlotEnd(slot: JobSlot): string {
  const record =
    slot as unknown as Record<
      string,
      unknown
    >;

  return getString(
    record["end"]
  ).trim();
}

function getSlotLabel(slot: JobSlot): string {
  const record =
    slot as unknown as Record<
      string,
      unknown
    >;

  return (
    getString(
      record["outlet_name"]
    ) ||
    getString(
      record["location_name"]
    ) ||
    getString(
      record["outlet_id"]
    ) ||
    getString(
      record["location_id"]
    ) ||
    getString(record["shift"]) ||
    ""
  ).trim();
}

function getSlotShortLabel(
  slot: JobSlot
): string {
  if (isOffSlot(slot)) {
    return "OFF";
  }

  if (isSchoolSlot(slot)) {
    return "School";
  }

  const label =
    getSlotLabel(slot);

  return label
    .replace(/^OCD\s*-\s*/i, "")
    .replace(/^IHM\s*-\s*/i, "")
    .replace(/^IFM\s*-\s*/i, "")
    .replace(
      /\s*-\s*/g,
      " "
    )
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 24);
}

function getSlotShortTime(
  slot: JobSlot
): string {
  const start =
    getSlotStart(slot);

  const end =
    getSlotEnd(slot);

  if (
    !start ||
    !end ||
    isOffSlot(slot) ||
    isSchoolSlot(slot)
  ) {
    return "";
  }

  return `${start.slice(
    0,
    5
  )}-${end.slice(0, 5)}`;
}

function parseDateLocal(
  value: string
): Date | null {
  if (!value) {
    return null;
  }

  const parts =
    value
      .split("-")
      .map(Number);

  if (parts.length !== 3) {
    return null;
  }

  const [
    year,
    month,
    day,
  ] = parts;

  if (
    !year ||
    !month ||
    !day
  ) {
    return null;
  }

  return new Date(
    year,
    month - 1,
    day
  );
}

function toDateKey(
  date: Date
): string {
  const year =
    date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getWeekStartSunday(
  slots: JobSlot[]
): Date {
  const dates = slots
    .map((slot) =>
      parseDateLocal(
        getSlotDate(slot)
      )
    )
    .filter(
      (
        date
      ): date is Date =>
        date !== null
    )
    .sort(
      (a, b) =>
        a.getTime() -
        b.getTime()
    );

  const firstDate =
    dates[0] ??
    new Date();

  const start =
    new Date(firstDate);

  start.setDate(
    firstDate.getDate() -
      firstDate.getDay()
  );

  return start;
}

function buildWeekCells(
  slots: JobSlot[],
  startDate: string
): DayCell[] {
  const weekStart =
    parseDateLocal(
      startDate
    ) ??
    getWeekStartSunday(
      slots
    );

  const todayKey =
    toDateKey(
      new Date()
    );

  return Array.from({
    length: 7,
  }).map((_, index) => {
    const date =
      new Date(
        weekStart
      );

    date.setDate(
      weekStart.getDate() +
        index
    );

    const dateKey =
      toDateKey(date);

    const daySlots =
      slots
        .filter(
          (slot) =>
            getSlotDate(
              slot
            ) === dateKey
        )
        .sort((a, b) => {
          const aOff =
            isOffSlot(a)
              ? 1
              : 0;

          const bOff =
            isOffSlot(b)
              ? 1
              : 0;

          if (
            aOff !== bOff
          ) {
            return (
              aOff - bOff
            );
          }

          return getSlotStart(
            a
          ).localeCompare(
            getSlotStart(b)
          );
        });

    return {
      dayLabel:
        DAY_NAMES[index] ??
        "",

      dateLabel: String(
        date.getDate()
      ),

      dateKey,

      isToday:
        dateKey ===
        todayKey,

      slots: daySlots,
    };
  });
}

function getTodaySlot(
  slots: JobSlot[]
): JobSlot | null {
  const todayKey =
    toDateKey(
      new Date()
    );

  const todaySlots =
    slots.filter(
      (slot) =>
        getSlotDate(
          slot
        ) === todayKey
    );

  return (
    todaySlots[0] ??
    slots[0] ??
    null
  );
}

function getWorkerTypeLabel(
  worker: RuntimeWorkerWeek["worker"]
): string {
  const record =
    worker as unknown as Record<
      string,
      unknown
    >;

  return (
    getString(
      record["worker_type"]
    ) ||
    getString(
      record["type"]
    ) ||
    getString(
      record[
        "employment_type"
      ]
    ) ||
    ""
  ).trim();
}

function getSelectedTitle(
  slot: JobSlot | null,
  t: (key: string) => string
): string {
  if (!slot) {
    return t(
      "scheduler.runtime.noResponse"
    );
  }

  if (isOffSlot(slot)) {
    return t(
      "scheduler.runtime.off"
    );
  }

  if (isSchoolSlot(slot)) {
    return t(
      "scheduler.runtime.school"
    );
  }

  return (
    getSlotLabel(slot) ||
    t(
      "scheduler.runtime.unknownOutlet"
    )
  );
}

function getSelectedTime(
  slot: JobSlot | null
): string {
  if (
    !slot ||
    isOffSlot(slot) ||
    isSchoolSlot(slot)
  ) {
    return "";
  }

  const start =
    getSlotStart(slot);

  const end =
    getSlotEnd(slot);

  if (!start || !end) {
    return "";
  }

  return `${start} → ${end}`;
}

function toQuickLoadShift(
  slot: JobSlot
): QuickLoadShift {
  const label =
    getSlotLabel(slot);

  return {
    id: slot.id,

    date:
      getSlotDate(slot),

    shift: label,

    outletId: label,

    outletName: label,

    outletShortCode:
      label,

    start:
      getSlotStart(slot),

    end:
      getSlotEnd(slot),

    workerId: "",

    workerName: "",

    status: "",

    durationHours: 0,

    isOff:
      isOffSlot(slot),

    isClosed: false,
  };
}

function getSlotTone(
  slot: JobSlot | null
): string {
  if (!slot) {
    return "bg-slate-50 text-slate-400";
  }

  return getQuickLoadShiftColorClass(
    toQuickLoadShift(slot)
  );
}

function renderStatusBadge(
  slot: JobSlot | null,
  notifyState: RuntimeWorkerWeek["notifyState"],
  t: (key: string) => string
) {
  const state = slot
    ? getSlotResponseState(
        slot
      )
    : "none";

  if (
    state ===
    "accepted"
  ) {
    return (
      <div className="rounded-full bg-emerald-100 px-3 py-1 text-[10px] font-bold text-emerald-700">
        {t(
          "scheduler.runtime.accepted"
        )}
      </div>
    );
  }

  if (
    state === "pending"
  ) {
    return (
      <div className="rounded-full bg-amber-100 px-3 py-1 text-[10px] font-bold text-amber-700">
        {t(
          "scheduler.runtime.awaiting"
        )}
      </div>
    );
  }

  if (
    state ===
    "rejected"
  ) {
    return (
      <div className="rounded-full bg-red-100 px-3 py-1 text-[10px] font-bold text-red-700">
        {t(
          "scheduler.runtime.rejected"
        )}
      </div>
    );
  }

  if (
    state === "sent"
  ) {
    return (
      <div className="rounded-full bg-amber-100 px-3 py-1 text-[10px] font-bold text-amber-700">
        {t(
          "scheduler.runtime.sent"
        )}
      </div>
    );
  }

  if (
    notifyState ===
    "pending"
  ) {
    return (
      <div className="rounded-full bg-amber-100 px-3 py-1 text-[10px] font-bold text-amber-700">
        {t(
          "scheduler.runtime.awaiting"
        )}
      </div>
    );
  }

  if (
    notifyState ===
    "accepted"
  ) {
    return (
      <div className="rounded-full bg-emerald-100 px-3 py-1 text-[10px] font-bold text-emerald-700">
        {t(
          "scheduler.runtime.accepted"
        )}
      </div>
    );
  }

  return (
    <div className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold text-slate-600">
      {t(
        `scheduler.runtime.notifyState.${notifyState}`
      )}
    </div>
  );
}

export default function RuntimeWorkerCard({
  item,
  startDate,
}: Props) {
  const { t } =
    useI18n();

  const weekCells =
    useMemo(
      () =>
        buildWeekCells(
          item.slots,
          startDate
        ),
      [
        item.slots,
        startDate,
      ]
    );

  const todaySlot =
    useMemo(
      () =>
        getTodaySlot(
          item.slots
        ),
      [item.slots]
    );

  const [
    selectedSlot,
    setSelectedSlot,
  ] = useState<
    JobSlot | null
  >(todaySlot);

  useEffect(() => {
    setSelectedSlot(
      todaySlot
    );
  }, [todaySlot]);

  const workerName =
    item.worker.name ||
    item.worker.id;

  const workerType =
    getWorkerTypeLabel(
      item.worker
    );

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-200 text-sm font-bold text-slate-700">
          {workerName
            .slice(0, 1)
            .toUpperCase()}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <div className="truncate text-lg font-bold leading-tight text-slate-900">
              {workerName}
            </div>

            {workerType ? (
              <div className="rounded-md bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-blue-700">
                {
                  workerType
                }
              </div>
            ) : null}
          </div>

          <div className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            {t(
              "scheduler.runtime.today"
            )}
          </div>

          <div className="mt-0.5 truncate text-sm font-semibold text-slate-900">
            {getSelectedTitle(
              selectedSlot,
              t
            )}
          </div>

          {getSelectedTime(
            selectedSlot
          ) ? (
            <div className="text-xs text-slate-700">
              {getSelectedTime(
                selectedSlot
              )}
            </div>
          ) : null}
        </div>

        <div className="shrink-0 text-right">
          {renderStatusBadge(
            selectedSlot,
            item.notifyState,
            t
          )}

          <div className="mt-2 text-[11px] text-slate-500">
            {item.totalHours.toFixed(
              0
            )}
            h
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-1">
        {weekCells.map(
          (
            cell,
            index
          ) => (
            <div
              key={`${item.worker.id}-${cell.dateKey}-${index}`}
              className="min-w-0"
            >
              <div
                className={[
                  "text-center text-[9px] font-bold",
                  cell.isToday
                    ? "text-emerald-700"
                    : "text-slate-500",
                ].join(
                  " "
                )}
              >
                {
                  cell.dayLabel
                }
              </div>

              <div
                className={[
                  "text-center text-[9px]",
                  cell.isToday
                    ? "font-bold text-emerald-700"
                    : "text-slate-400",
                ].join(
                  " "
                )}
              >
                {
                  cell.dateLabel
                }
              </div>

              <div className="mt-1 flex h-[58px] flex-col gap-0.5 overflow-hidden rounded-lg bg-slate-50 p-0.5">
                {cell.slots
                  .length ===
                0 ? (
                  <div className="flex h-full items-center justify-center text-[10px] text-slate-400">
                    -
                  </div>
                ) : (
                  cell.slots
                    .slice(
                      0,
                      2
                    )
                    .map(
                      (
                        slot,
                        slotIndex
                      ) => {
                        const label =
                          getSlotShortLabel(
                            slot
                          );

                        const time =
                          getSlotShortTime(
                            slot
                          );

                        const isSelected =
                          selectedSlot
                            ?.id ===
                          slot.id;

                        return (
                          <button
                            key={`${item.worker.id}-${cell.dateKey}-${slot.id}-${slotIndex}`}
                            type="button"
                            title={`${getSlotLabel(slot)} ${time}`.trim()}
                            onClick={() =>
                              setSelectedSlot(
                                slot
                              )
                            }
                            className={[
                              "flex min-h-0 flex-1 flex-col items-center justify-center rounded-md px-1 text-center text-[9px] font-bold leading-tight transition",
                              getSlotTone(
                                slot
                              ),
                              isSelected
                                ? "ring-2 ring-slate-900"
                                : "",
                            ].join(
                              " "
                            )}
                          >
<div className="line-clamp-2 break-words text-[8px] leading-tight">
  {label}
</div>

                            {time ? (
                              <div className="max-w-full truncate text-[8px]">
                                {
                                  time
                                }
                              </div>
                            ) : null}
                          </button>
                        );
                      }
                    )
                )}
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}