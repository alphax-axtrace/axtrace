// src/components/scheduler/shared/availabilityCommunication.ts

import type { QuickLoadAvailabilityOverlay } from "../quickload/availabilityTypes";
import type {
  QuickLoadShift,
  QuickLoadWorkerWeekRow,
} from "../quickload/types";

export type AvailabilityCommunicationChannel =
  | "whatsapp"
  | "wechat"
  | "clipboard";

export type AvailabilityCommunicationLabels = {
  title: string;
  period: string;
  fullDay: string;
  after: string;
  before: string;
  off: string;
  leave: string;
  school: string;
  needHelp: string;
};

type BuildAvailabilityCommunicationTextInput = {
  rows: QuickLoadWorkerWeekRow[];
  labels: AvailabilityCommunicationLabels;
  channel?: AvailabilityCommunicationChannel;
  locale?: string;
};

function formatDayMonthYear(isoDate: string, locale: string): string {
  const date = new Date(isoDate);

  return date.toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatWeekday(isoDate: string, locale: string): string {
  const date = new Date(isoDate);

  const dayMonth = date.toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
  });

  const weekday = date.toLocaleDateString(locale, {
    weekday: "short",
  });

  return `${dayMonth} ${weekday}`;
}

function buildPeriodLabel(input: {
  template: string;
  start: string;
  end: string;
}): string {
  return input.template
    .replace("{start}", input.start)
    .replace("{end}", input.end);
}

function buildAvailabilityValue(input: {
  overlay?: QuickLoadAvailabilityOverlay;
  labels: AvailabilityCommunicationLabels;
}): string {
  const { overlay, labels } = input;

  if (!overlay) {
    return labels.fullDay;
  }

  if (overlay.mode === "ALL_DAY") {
    return labels.fullDay;
  }

  if (overlay.mode === "AFTER") {
    return `${labels.after} ${overlay.start ?? ""}`.trim();
  }

  if (overlay.mode === "BEFORE") {
    return `${labels.before} ${overlay.end ?? ""}`.trim();
  }

  if (overlay.mode === "BETWEEN" && overlay.displayType === "constraint") {
    return `${labels.school} ${overlay.start ?? ""}-${overlay.end ?? ""}`.trim();
  }

  if (overlay.mode === "BETWEEN") {
    return `${overlay.start ?? ""}-${overlay.end ?? ""}`.trim();
  }

  if (overlay.mode === "OFF" || overlay.mode === "UNAVAILABLE") {
    return labels.off;
  }

  if (overlay.mode === "LEAVE") {
    return labels.leave;
  }

  if (overlay.mode === "NEED_HELP") {
    return labels.needHelp;
  }

  return overlay.label;
}

function getShiftOutletLabel(shifts: QuickLoadShift[]): string {
  const outletNames = Array.from(
    new Set(
      shifts
        .filter((shift) => !shift.isOff)
        .map(
          (shift) =>
            shift.outletName || shift.outletShortCode || shift.outletId,
        )
        .map((value) => value.trim())
        .filter(Boolean),
    ),
  );

  return outletNames.join(" / ");
}

export function buildAvailabilityCommunicationText(
  input: BuildAvailabilityCommunicationTextInput,
): string {
  const { rows, labels, locale = "en-SG" } = input;

  const lines: string[] = [];

  const allDates = rows
    .flatMap((row) => row.days.map((day) => day.date))
    .filter(Boolean)
    .sort();

  const firstDate = allDates[0];
  const lastDate = allDates[allDates.length - 1];

  if (firstDate && lastDate) {
    const formattedStart = formatDayMonthYear(firstDate, locale);
    const formattedEnd = formatDayMonthYear(lastDate, locale);

    lines.push(labels.title);
    lines.push(
      buildPeriodLabel({
        template: labels.period,
        start: formattedStart,
        end: formattedEnd,
      }),
    );
    lines.push("");
  }

  rows.forEach((row) => {
    const normalizedWorkerId = row.worker.id.trim().toUpperCase();

    if (
      normalizedWorkerId.includes("MISC_CREW") ||
      normalizedWorkerId.includes("MISC")
    ) {
      return;
    }

    if (!row.worker.active) {
      return;
    }

    lines.push(row.worker.name);

    row.days.forEach((day) => {
      const overlay = day.availability?.[0];
      const weekday = formatWeekday(day.date, locale);

      const value = buildAvailabilityValue({
        overlay,
        labels,
      });

      const outletLabel = getShiftOutletLabel(day.shifts);
      const outletSuffix = outletLabel ? ` - ${outletLabel}` : "";

      lines.push(`${weekday} - ${value}${outletSuffix}`);
    });

    lines.push("");
  });

  return lines.join("\n").trim();
}
