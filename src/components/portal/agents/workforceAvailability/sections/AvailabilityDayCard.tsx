"use client";

import { useEffect, useMemo, useState } from "react";

import { useI18n } from "@/i18n/LanguageProvider";

import type {
  AvailabilityEntry,
  AvailabilityMode,
} from "../types";

type Props = {
  date: string;
  value: AvailabilityEntry | null;
  onChange: (entry: AvailabilityEntry | null) => void;
  forceExpanded?: boolean;
  mode?: "part_time" | "full_time_off";
};

type ExceptionMode = Extract<
  AvailabilityMode,
  "AFTER" | "BEFORE" | "BETWEEN"
>;

const EXCEPTION_MODES: ExceptionMode[] = [
  "AFTER",
  "BEFORE",
  "BETWEEN",
];

function parseLocalDate(date: string) {
  return new Date(`${date}T00:00:00`);
}

function formatDateParts(date: string) {
  const localDate = parseLocalDate(date);

  return {
    weekday: localDate.toLocaleDateString("en-SG", {
      weekday: "short",
    }),
    dayMonth: localDate.toLocaleDateString("en-SG", {
      day: "numeric",
      month: "short",
    }),
  };
}

function formatTimeLabel(value?: string) {
  if (!value) {
    return "";
  }

  const [hourRaw, minuteRaw] = value.split(":");

  const hour = Number(hourRaw);
  const minute = Number(minuteRaw);

  if (
    Number.isNaN(hour) ||
    Number.isNaN(minute)
  ) {
    return value;
  }

  const date = new Date();
  date.setHours(hour, minute, 0, 0);

  return date.toLocaleTimeString("en-SG", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function buildEntry(
  date: string,
  mode: "ALL_DAY" | ExceptionMode,
  current: AvailabilityEntry | null,
): AvailabilityEntry {
  if (mode === "ALL_DAY") {
    return {
      date,
      availability_mode: "ALL_DAY",
      note: current?.note ?? "",
    };
  }

  if (mode === "AFTER") {
    return {
      date,
      availability_mode: "AFTER",
      start_time: current?.start_time ?? "16:00",
      note: current?.note ?? "",
    };
  }

  if (mode === "BEFORE") {
    return {
      date,
      availability_mode: "BEFORE",
      end_time: current?.end_time ?? "18:00",
      note: current?.note ?? "",
    };
  }

  return {
    date,
    availability_mode: "BETWEEN",
    start_time: current?.start_time ?? "10:00",
    end_time: current?.end_time ?? "14:00",
    note: current?.note ?? "",
  };
}

function buildOffEntry(
  date: string,
  current: AvailabilityEntry | null,
): AvailabilityEntry {
  return {
    date,
    availability_mode: "OFF",
    note: current?.note ?? "",
  };
}

function getSummary(
  entry: AvailabilityEntry | null,
  t: (key: string) => string,
  mode: "part_time" | "full_time_off",
) {
  if (!entry) {
    return mode === "full_time_off"
      ? t("workforceAvailability.available")
      : t("workforceAvailability.unavailable");
  }

  if (entry.availability_mode === "OFF") {
    return t("workforceAvailability.off");
  }

  if (entry.availability_mode === "ALL_DAY") {
    return t("workforceAvailability.fullDay");
  }

  if (entry.availability_mode === "AFTER") {
    return `${t("workforceAvailability.after")} ${formatTimeLabel(
      entry.start_time,
    )}`;
  }

  if (entry.availability_mode === "BEFORE") {
    return `${t("workforceAvailability.before")} ${formatTimeLabel(
      entry.end_time,
    )}`;
  }

  if (entry.availability_mode === "BETWEEN") {
    return `${formatTimeLabel(
      entry.start_time,
    )} – ${formatTimeLabel(entry.end_time)}`;
  }

  return t("workforceAvailability.notSet");
}

export default function AvailabilityDayCard({
  date,
  value,
  onChange,
  forceExpanded,
  mode = "part_time",
}: Props) {
  const { t } = useI18n();

  const [draft, setDraft] =
    useState<AvailabilityEntry | null>(value);

  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  useEffect(() => {
    if (typeof forceExpanded === "boolean") {
      setExpanded(forceExpanded);
    }
  }, [forceExpanded]);

  const dateParts = useMemo(
    () => formatDateParts(date),
    [date],
  );

const summary = useMemo(
  () => getSummary(draft, t, mode),
  [draft, t, mode],
);

  function commit(next: AvailabilityEntry | null) {
    setDraft(next);
    onChange(next);
  }

  function setFullDay() {
    commit(buildEntry(date, "ALL_DAY", draft));
    setExpanded(false);
  }

function toggleFullTimeOff() {
  if (draft?.availability_mode === "OFF") {
    commit(null);
    setExpanded(false);
    return;
  }

  commit(buildOffEntry(date, draft));
  setExpanded(false);
}

  function selectException(mode: ExceptionMode) {
    const next = buildEntry(date, mode, draft);

    setDraft(next);
    onChange(next);
    setExpanded(true);
  }

  function updateTime(
    field: "start_time" | "end_time",
    next: string,
  ) {
    if (!draft) {
      return;
    }

    const nextDraft = {
      ...draft,
      [field]: next,
    };

    setDraft(nextDraft);
    onChange(nextDraft);
  }

  function updateNote(note: string) {
    if (!draft) {
      return;
    }

    const nextDraft = {
      ...draft,
      note,
    };

    setDraft(nextDraft);
    onChange(nextDraft);
  }

  function handleDone() {
    setExpanded(false);
  }

  const exceptionLabel: Record<ExceptionMode, string> = {
    AFTER: t("workforceAvailability.after"),
    BEFORE: t("workforceAvailability.before"),
    BETWEEN: t("workforceAvailability.between"),
  };

  const canShowDetail =
    expanded &&
    draft &&
    draft.availability_mode !== "ALL_DAY";

  const isFullDay = draft?.availability_mode === "ALL_DAY";
  const isNotSet = !draft;
  const showFullDayPill = isFullDay || isNotSet;

  return (
    <section className="min-h-[60px] rounded-xl border border-[#d7dde8] bg-white shadow-sm">
      <div className="flex items-center gap-2 px-2.5 py-1.5">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="flex w-[58px] shrink-0 flex-col items-center justify-center rounded-lg border border-[#e5e7eb] bg-[#f8fafc] px-1.5 py-1.5 text-center"
        >
          <span className="text-[14px] font-bold leading-none text-[#101827]">
            {dateParts.weekday}
          </span>
          <span className="mt-1 text-[11px] font-semibold leading-none text-[#667085]">
            {dateParts.dayMonth}
          </span>
        </button>

        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="block w-full text-left"
          >
            <div className="truncate text-[15px] font-bold leading-tight text-[#101827]">
              {summary}
            </div>
{draft?.note?.trim() ? (
  <div className="mt-1 line-clamp-1 text-[12px] font-medium text-[#667085]">
    {draft.note}
  </div>
) : null}
          </button>
        </div>

{mode === "full_time_off" ? (
  <button
    type="button"
    onClick={toggleFullTimeOff}
    className={[
      "shrink-0 rounded-lg px-2.5 py-2 text-[14px] font-bold transition",
      draft?.availability_mode === "OFF"
        ? "bg-[#fee2e2] text-[#991b1b]"
        : "bg-[#dcfce7] text-[#166534]",
    ].join(" ")}
  >
    {draft?.availability_mode === "OFF"
      ? t("workforceAvailability.off")
      : t("workforceAvailability.available")}
  </button>
) : showFullDayPill ? (
  <button
    type="button"
    onClick={setFullDay}
    className={[
      "shrink-0 rounded-lg px-2.5 py-2 text-[14px] font-bold transition",
      isFullDay
        ? "bg-[#dcfce7] text-[#166534]"
        : "bg-[#eef5ff] text-[#0758e8]",
    ].join(" ")}
  >
    {t("workforceAvailability.fullDay")}
  </button>
) : (
  <button
    type="button"
    onClick={() => setExpanded((prev) => !prev)}
    className="shrink-0 rounded-lg bg-[#f1f5f9] px-2.5 py-2 text-[14px] font-bold text-[#0758e8]"
  >
    {expanded
      ? t("workforceAvailability.close")
      : t("workforceAvailability.edit")}
  </button>
)}
      </div>

      {expanded && mode !== "full_time_off" ? (
        <div className="border-t border-[#edf1f7] px-2.5 pb-2.5 pt-2">
          <div className="mb-3 grid grid-cols-3 gap-2">
            {EXCEPTION_MODES.map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => selectException(mode)}
                className={[
                  "rounded-lg border px-2 py-2.5 text-[15px] font-semibold transition",
                  draft?.availability_mode === mode
                    ? "border-[#93c5fd] bg-[#eff6ff] text-[#0758e8]"
                    : "border-[#d7dde8] bg-white text-[#101827]",
                ].join(" ")}
              >
                {exceptionLabel[mode]}
              </button>
            ))}
          </div>

          {canShowDetail ? (
            <div className="space-y-3">
              {draft.availability_mode === "AFTER" ? (
                <label className="block">
                  <span className="mb-1 block text-[14px] font-semibold text-[#667085]">
                    {t("workforceAvailability.startTime")}
                  </span>
                  <input
                    type="time"
                    value={draft.start_time ?? "16:00"}
                    onChange={(event) =>
                      updateTime(
                        "start_time",
                        event.target.value,
                      )
                    }
                    className="h-12 w-full rounded-lg border border-[#d7dde8] bg-white px-3 text-[16px] font-medium text-[#101827] outline-none"
                  />
                </label>
              ) : null}

              {draft.availability_mode === "BEFORE" ? (
                <label className="block">
                  <span className="mb-1 block text-[14px] font-semibold text-[#667085]">
                    {t("workforceAvailability.endTime")}
                  </span>
                  <input
                    type="time"
                    value={draft.end_time ?? "18:00"}
                    onChange={(event) =>
                      updateTime(
                        "end_time",
                        event.target.value,
                      )
                    }
                    className="h-12 w-full rounded-lg border border-[#d7dde8] bg-white px-3 text-[16px] font-medium text-[#101827] outline-none"
                  />
                </label>
              ) : null}

              {draft.availability_mode === "BETWEEN" ? (
                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="mb-1 block text-[14px] font-semibold text-[#667085]">
                      {t("workforceAvailability.startTime")}
                    </span>
                    <input
                      type="time"
                      value={draft.start_time ?? "10:00"}
                      onChange={(event) =>
                        updateTime(
                          "start_time",
                          event.target.value,
                        )
                      }
                      className="h-12 w-full rounded-lg border border-[#d7dde8] bg-white px-3 text-[16px] font-medium text-[#101827] outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-[14px] font-semibold text-[#667085]">
                      {t("workforceAvailability.endTime")}
                    </span>
                    <input
                      type="time"
                      value={draft.end_time ?? "14:00"}
                      onChange={(event) =>
                        updateTime(
                          "end_time",
                          event.target.value,
                        )
                      }
                      className="h-12 w-full rounded-lg border border-[#d7dde8] bg-white px-3 text-[16px] font-medium text-[#101827] outline-none"
                    />
                  </label>
                </div>
              ) : null}

              <textarea
                placeholder={t(
                  "workforceAvailability.optionalNote",
                )}
                value={draft.note ?? ""}
                onChange={(event) =>
                  updateNote(event.target.value)
                }
                rows={2}
                className="min-h-[52px] w-full resize-none rounded-lg border border-[#d7dde8] bg-white px-3 py-2 text-[16px] font-medium leading-snug text-[#101827] outline-none"
              />

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={setFullDay}
                  className="flex-1 rounded-lg border border-[#d7dde8] bg-white px-3 py-3 text-[16px] font-bold text-[#0758e8]"
                >
                  {t("workforceAvailability.setToFullDay")}
                </button>

                <button
                  type="button"
                  onClick={handleDone}
                  className="flex-1 rounded-lg bg-[#0758e8] px-3 py-3 text-[16px] font-bold text-white"
                >
                  ✓ {t("workforceAvailability.done")}
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}