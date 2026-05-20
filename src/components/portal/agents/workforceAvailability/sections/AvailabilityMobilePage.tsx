"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "@/i18n/LanguageProvider";
import AvailabilityDayCard from "./AvailabilityDayCard";
import type { AvailabilityEntry } from "../types";
import Image from "next/image";
import type { AppLanguage } from "@/i18n/config";

type Props = {
  token: string;
  lang?: string;
};
function isAppLanguage(value: string): value is AppLanguage {
  return (
    value === "en" ||
    value === "zh-CN" ||
    value === "ms-MY" ||
    value === "th-TH"
  );
}
function formatLocalDate(date: Date) {
  const year = date.getFullYear();

  const month = String(date.getMonth() + 1).padStart(2, "0");

  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getNextWeekDatesFromToday() {
  const dates: string[] = [];

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const day = today.getDay();
  const daysUntilNextMonday = day === 0 ? 1 : 8 - day;

  const nextMonday = new Date(today);
  nextMonday.setDate(today.getDate() + daysUntilNextMonday);

  for (let index = 0; index < 7; index += 1) {
    const current = new Date(nextMonday);
    current.setDate(nextMonday.getDate() + index);

    dates.push(formatLocalDate(current));
  }

  return dates;
}

function getWeekDatesFromStart(weekStart: string) {
  const dates: string[] = [];

  const start = new Date(`${weekStart}T00:00:00`);

  if (Number.isNaN(start.getTime())) {
    return getNextWeekDatesFromToday();
  }

  for (let index = 0; index < 7; index += 1) {
    const current = new Date(start);

    current.setDate(start.getDate() + index);

    dates.push(formatLocalDate(current));
  }

  return dates;
}

function formatWeekRange(days: string[]) {
  if (days.length !== 7) {
    return "";
  }

  const first = new Date(`${days[0]}T00:00:00`);
  const last = new Date(`${days[6]}T00:00:00`);

  if (
    Number.isNaN(first.getTime()) ||
    Number.isNaN(last.getTime())
  ) {
    return "";
  }

  const firstDay = first.getDate();
  const lastDay = last.getDate();

  const month = last.toLocaleDateString("en-SG", {
    month: "long",
  });

  const year = last.getFullYear();

  return `${firstDay} – ${lastDay} ${month} ${year}`;
}

export default function AvailabilityMobilePage({
  token,
  lang,
}: Props) {
  const { t, setLang } = useI18n();
  const mountedRef = useRef(false);
  const [days, setDays] = useState<string[]>(() =>
  getNextWeekDatesFromToday(),
);

const weekRange = useMemo(() => formatWeekRange(days), [days]);

useEffect(() => {
  if (!lang || !isAppLanguage(lang)) {
    return;
  }

  setLang(lang);
}, [lang, setLang]);

const [entries, setEntries] = useState<
  Record<string, AvailabilityEntry | null>
>({});

const [saving, setSaving] = useState(false);
const [expandAll, setExpandAll] = useState(false);
const [showHelp, setShowHelp] = useState(false);
const [workerName, setWorkerName] = useState("");
const [
  availabilityMode,
  setAvailabilityMode,
] = useState<
  "part_time" | "full_time"
>("part_time");

  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saved" | "error"
  >("idle");

  function handleChange(
    date: string,
    entry: AvailabilityEntry | null,
  ) {
    setEntries((prev) => ({
      ...prev,
      [date]: entry,
    }));

    setSaveStatus("idle");
  }

const loadAvailability = useCallback(async () => {
  if (!token) return;

  try {
    const res = await fetch(
      `/api/workforce/availability/load?token=${encodeURIComponent(token)}`,
    );

    const result = await res.json();

    console.log("[availability-load]", result);

    if (!res.ok || result?.ok === false) {
      return;
    }

const weekStart = String(
  result.data?.week_start ?? "",
).trim();

if (weekStart) {
  setDays(
    getWeekDatesFromStart(weekStart),
  );
}

setWorkerName(
  String(result.data?.worker_name ?? "").trim(),
);
const employmentType = String(
  result.data?.employment_type ?? "",
)
  .trim()
  .toLowerCase();

setAvailabilityMode(
  employmentType.includes("full")
    ? "full_time"
    : "part_time",
);

    const nextEntries: Record<string, AvailabilityEntry | null> = {};

    for (const entry of result.data?.entries ?? []) {
      if (entry?.date) {
        nextEntries[entry.date] = entry;
      }
    }

    setEntries(nextEntries);
  } catch (error) {
    console.error("[availability-load] error", error);
  }
}, [token]);

useEffect(() => {
  if (mountedRef.current) return;

  mountedRef.current = true;
  void loadAvailability();
}, [loadAvailability]);

  async function handleSubmit() {
    console.log("[availability-submit] clicked");

const submitDays =
  days.length === 7
    ? days
    : getWeekDatesFromStart(days[0] ?? "");

const cleanEntries: AvailabilityEntry[] = submitDays.map(
  (date) => {
    const existing = entries[date];

    if (existing) {
      return existing;
    }

    if (availabilityMode === "full_time") {
      return {
        date,
        availability_mode: "ALL_DAY",
        note: "",
      };
    }

    return {
      date,
      availability_mode: "UNAVAILABLE",
      note: "",
    };
  },
);

const payload = {
  token,
  availability_mode: availabilityMode,
  entries: cleanEntries,
};

    console.log("[availability-submit] payload", {
      hasToken: Boolean(token),
      entriesCount: cleanEntries.length,
      entries: cleanEntries,
    });

    if (!token) {
      console.error(
        "[availability-submit] blocked: missing token",
      );

      setSaveStatus("error");
      return;
    }

    setSaving(true);
    setSaveStatus("idle");

    try {
      const res = await fetch(
        "/api/workforce/availability/save",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        },
      );

const rawText = await res.text();

let data: unknown = null;

try {
  data = rawText ? JSON.parse(rawText) : null;
} catch {
  data = rawText;
}

      console.log("[availability-submit] response", {
        ok: res.ok,
        status: res.status,
        data,
      });

      const result =
        data &&
        typeof data === "object" &&
        "ok" in data &&
        "saved" in data
          ? (data as { ok?: boolean; saved?: boolean })
          : null;

      if (
        !res.ok ||
        result?.ok === false ||
        result?.saved === false
      ) {
        console.error(
          "[availability-submit] save failed",
          data,
        );

        setSaveStatus("error");
        return;
      }

      console.log("[availability-submit] save ok");

await loadAvailability();
setSaveStatus("saved");
    } catch (error) {
      console.error(
        "[availability-submit] fetch error",
        error,
      );

      setSaveStatus("error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#fbfcff] text-[#08111f]">
      <div className="mx-auto flex w-full max-w-md flex-col px-3 pb-24 pt-3">
        <header className="mb-3">
          <div className="mb-3 flex items-center justify-between gap-3">
<Image
  src="/branding/infinix/logo-light.gif"
  alt="Infinix"
  width={140}
  height={44}
  priority
  className="h-11 w-auto object-contain"
/>

<button
  type="button"
  onClick={() => setShowHelp((prev) => !prev)}
  className="flex items-center gap-1.5 text-[16px] font-semibold text-[#0b57d0]"
>
              <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#0b57d0] text-sm">
                ?
              </span>
              {t("workforceAvailability.needHelp")}
            </button>
          </div>

<h1 className="text-[22px] font-bold leading-tight tracking-[-0.03em]">
  {availabilityMode === "full_time"
    ? t("workforceAvailability.fullTimeTitle")
    : t("workforceAvailability.partTimeTitle")}
</h1>
{workerName ? (
  <div className="mt-1 text-[15px] font-semibold text-[#667085]">
    {workerName}
  </div>
) : null}
        </header>
{showHelp ? (
  <div className="mb-3 rounded-xl border border-[#bfdbfe] bg-[#eff6ff] px-3 py-2 text-[14px] font-medium leading-snug text-[#1e3a8a]">
    {t("workforceAvailability.needHelpHint")}
  </div>
) : null}
        <section className="mb-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="min-w-0 text-[16px] font-bold tracking-[-0.02em]">
              {weekRange
                ? `${weekRange}`
                : t("workforceAvailability.weekUnavailable")}
            </div>

<button
  type="button"
  onClick={() => setExpandAll((prev) => !prev)}
  className="shrink-0 rounded-lg border border-[#d7dde8] bg-white px-3 py-2 text-[14px] font-semibold text-[#0b57d0] shadow-sm"
>
  {expandAll
    ? `↑ ${t("workforceAvailability.collapseAll")}`
    : `↓ ${t("workforceAvailability.expandAll")}`}
</button>
          </div>

          <div className="flex flex-col gap-[6px]">
            {days.map((date) => (
<AvailabilityDayCard
  key={date}
  date={date}
  value={entries[date] ?? null}
  forceExpanded={expandAll}
  mode={availabilityMode}
  onChange={(entry) => handleChange(date, entry)}
/>
            ))}
          </div>
        </section>

        {saveStatus === "saved" ? (
          <div className="rounded-2xl border border-[#bbf7d0] bg-[#f0fdf4] px-4 py-3 text-[16px] font-medium text-[#166534]">
            {t("workforceAvailability.saved")}
          </div>
        ) : null}

        {saveStatus === "error" ? (
          <div className="rounded-2xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[16px] font-medium text-[#991b1b]">
            {t("workforceAvailability.saveFailed")}
          </div>
        ) : null}
<div className="mt-5 flex items-start gap-2 rounded-xl border border-[#e5e7eb] bg-white px-3 py-3 text-[14px] font-medium leading-snug text-[#667085]">
  <span className="mt-[1px]">🔒</span>

  <span>
    {t("workforceAvailability.visibleAfterSubmit")}
  </span>
</div>
      </div>

      <div className="fixed inset-x-0 bottom-0 bg-white/95 px-3 pb-3 pt-2 backdrop-blur">
        <div className="mx-auto w-full max-w-md">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0758e8] px-4 py-3 text-[17px] font-bold text-white shadow-[0_10px_24px_rgba(7,88,232,0.25)] transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>➤</span>
            {saving
              ? t("workforceAvailability.saving")
              : t("workforceAvailability.submit")}
          </button>

          <div className="mt-2 flex items-center gap-2 text-center text-[12px] font-medium text-[#667085]">
            <div className="h-px flex-1 bg-[#e5e7eb]" />
            <div>
              {t("workforceAvailability.poweredBy")}
            </div>
            <div className="h-px flex-1 bg-[#e5e7eb]" />
          </div>
        </div>
      </div>
    </div>
  );
}