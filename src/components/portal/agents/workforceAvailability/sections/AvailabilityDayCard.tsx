"use client";

import { useEffect, useState } from "react";

import { useI18n } from "@/i18n/LanguageProvider";

import type {
  AvailabilityEntry,
  AvailabilityMode,
} from "../types";

type Props = {
  date: string;
  value: AvailabilityEntry | null;
  onChange: (entry: AvailabilityEntry | null) => void;
};

const MODES: AvailabilityMode[] = [
  "ALL_DAY",
  "AFTER",
  "BEFORE",
  "BETWEEN",
];

function formatDay(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString(
    "en-SG",
    {
      weekday: "short",
      day: "numeric",
      month: "short",
    },
  );
}

function buildEntry(
  date: string,
  mode: AvailabilityMode,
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
      end_time: current?.end_time ?? "17:00",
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

export default function AvailabilityDayCard({
  date,
  value,
  onChange,
}: Props) {
  const { t } = useI18n();

  const [draft, setDraft] =
    useState<AvailabilityEntry | null>(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const isAvailable = Boolean(draft);

  const mode: AvailabilityMode =
    draft?.availability_mode ?? "ALL_DAY";

  function commit(next: AvailabilityEntry | null) {
    setDraft(next);
    onChange(next);
  }

  function toggleAvailable(enabled: boolean) {
    if (!enabled) {
      commit(null);
      return;
    }

    commit(buildEntry(date, "ALL_DAY", draft));
  }

  function setMode(nextMode: AvailabilityMode) {
    commit(buildEntry(date, nextMode, draft));
  }

  function updateTime(
    field: "start_time" | "end_time",
    next: string,
  ) {
    const safeDraft =
      draft ?? buildEntry(date, "AFTER", draft);

    const nextDraft = {
      ...safeDraft,
      [field]: next,
    };

    setDraft(nextDraft);
    onChange(nextDraft);
  }

  const labelByMode: Record<AvailabilityMode, string> = {
    ALL_DAY: t("workforceAvailability.allDay"),
    AFTER: t("workforceAvailability.after"),
    BEFORE: t("workforceAvailability.before"),
    BETWEEN: t("workforceAvailability.between"),
  };

  return (
    <section className="rounded-lg border border-[#e2e8f0] bg-white px-2 py-1.5 shadow-sm">
      <div className="flex items-center gap-1.5">
        <div className="w-[74px] shrink-0 text-[13px] font-semibold leading-none text-[#0f172a]">
          {formatDay(date)}
        </div>

        <button
          type="button"
          onClick={() =>
            toggleAvailable(!isAvailable)
          }
          className={[
            "h-7 rounded-md px-2 text-[10px] font-medium leading-none transition whitespace-nowrap",
isAvailable
  ? "border border-[#bfdbfe] bg-[#eff6ff] text-[#1d4ed8]"
  : "border border-[#e2e8f0] bg-white text-[#94a3b8]"
          ].join(" ")}
        >
          {t("workforceAvailability.available")}
        </button>

        {isAvailable ? (
          <div className="flex min-w-0 flex-1 gap-1 overflow-hidden">
            {MODES.map((item) => (
<button
  key={item}
  type="button"
  onClick={() => setMode(item)}
  className={[
    "h-7 min-w-0 flex-1 rounded-md border px-1 text-[10px] font-semibold leading-none transition",
    mode === item
      ? "border-[#93c5fd] bg-[#eff6ff] text-[#1d4ed8]"
      : "border-[#e2e8f0] bg-white text-[#0f172a]",
  ].join(" ")}
>
  <span className="block truncate">
    {labelByMode[item]}
  </span>
</button>
            ))}
          </div>
        ) : null}
      </div>

      {draft &&
      draft.availability_mode !== "ALL_DAY" ? (
        <div className="mt-1.5 space-y-1.5">
          {draft.availability_mode === "AFTER" ? (
            <input
              type="time"
              value={draft.start_time ?? "16:00"}
              onChange={(event) =>
                updateTime(
                  "start_time",
                  event.target.value,
                )
              }
              className="h-8 w-full rounded-md border border-[#e2e8f0] bg-white px-2 text-[16px] leading-none text-[#0f172a] outline-none"
            />
          ) : null}

          {draft.availability_mode === "BEFORE" ? (
            <input
              type="time"
              value={draft.end_time ?? "17:00"}
              onChange={(event) =>
                updateTime(
                  "end_time",
                  event.target.value,
                )
              }
              className="h-8 w-full rounded-md border border-[#e2e8f0] bg-white px-2 text-[16px] leading-none text-[#0f172a] outline-none"
            />
          ) : null}

          {draft.availability_mode === "BETWEEN" ? (
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="time"
                value={draft.start_time ?? "10:00"}
                onChange={(event) =>
                  updateTime(
                    "start_time",
                    event.target.value,
                  )
                }
                className="h-8 w-full rounded-md border border-[#e2e8f0] bg-white px-2 text-[16px] leading-none text-[#0f172a] outline-none"
              />

              <input
                type="time"
                value={draft.end_time ?? "14:00"}
                onChange={(event) =>
                  updateTime(
                    "end_time",
                    event.target.value,
                  )
                }
                className="h-8 w-full rounded-md border border-[#e2e8f0] bg-white px-2 text-[16px] leading-none text-[#0f172a] outline-none"
              />
            </div>
          ) : null}

          <textarea
            placeholder={t(
              "workforceAvailability.optionalNote",
            )}
            value={draft.note ?? ""}
            onChange={(event) =>
              commit({
                ...draft,
                note: event.target.value,
              })
            }
            rows={1}
            className="min-h-[32px] w-full resize-none rounded-md border border-[#e2e8f0] bg-white px-2 py-1 text-[16px] leading-tight text-[#0f172a] outline-none"
          />
        </div>
      ) : null}
    </section>
  );
}