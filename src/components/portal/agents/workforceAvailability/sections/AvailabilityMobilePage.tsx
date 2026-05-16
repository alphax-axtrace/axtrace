"use client";

import { useState } from "react";

import { useI18n } from "@/i18n/LanguageProvider";

import AvailabilityDayCard from "./AvailabilityDayCard";

import type {
  AvailabilityEntry,
} from "../types";

type Props = {
  token: string;
};

const DAYS = [
  "2026-05-18",
  "2026-05-19",
  "2026-05-20",
  "2026-05-21",
  "2026-05-22",
  "2026-05-23",
  "2026-05-24",
];

export default function AvailabilityMobilePage({
  token,
}: Props) {
  const { t } = useI18n();

  const [entries, setEntries] = useState<
    Record<string, AvailabilityEntry | null>
  >({});

  function handleChange(
    date: string,
    entry: AvailabilityEntry | null,
  ) {
    setEntries((prev) => ({
      ...prev,
      [date]: entry,
    }));
  }

  function handleSubmit() {
    const payload = {
      token,
      entries: Object.values(entries).filter(Boolean),
    };

    console.log(payload);
  }

  return (
    <div className="min-h-screen bg-[#f6f8fc] text-[#0f172a]">
      <div className="mx-auto flex w-full max-w-md flex-col px-4 pb-28 pt-6">

        <div className="mb-6">
          <h1 className="text-2xl font-semibold">
            {t("workforceAvailability.title")}
          </h1>

          <div className="mt-3 rounded-2xl border border-[#e2e8f0] bg-white p-4 text-sm">
              {t("workforceAvailability.noEntrySubtitle")}
          </div>
        </div>

        <div className="space-y-4">
          {DAYS.map((date) => (
            <AvailabilityDayCard
              key={date}
              date={date}
              value={entries[date] ?? null}
              onChange={(entry) =>
                handleChange(date, entry)
              }
            />
          ))}
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 border-t border-[#e2e8f0] bg-white p-4">
        <div className="mx-auto w-full max-w-md">
          <button
            onClick={handleSubmit}
            className="w-full rounded-xl border border-[#cbd5e1] bg-white px-4 py-3 text-[16px] font-medium text-[#0f172a] transition active:scale-[0.99]"
          >
            {t("workforceAvailability.submit")}
          </button>

          <div className="mt-2 text-center text-xs text-[#64748b]">
            {t("workforceAvailability.privacy")}
          </div>
        </div>
      </div>
    </div>
  );
}