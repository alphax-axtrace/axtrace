// src/components/scheduler/shared/availabilityCommunication.ts

import type {
  QuickLoadAvailabilityOverlay,
} from "../quickload/availabilityTypes";

import type {
  QuickLoadWorkerWeekRow,
} from "../quickload/types";

export type AvailabilityCommunicationChannel =
  | "whatsapp"
  | "wechat"
  | "clipboard";

export type AvailabilityCommunicationLabels = {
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

function formatWeekday(
  isoDate: string,
  locale: string
): string {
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

  if (
    overlay.mode === "BETWEEN" &&
    overlay.displayType === "constraint"
  ) {
    return `${labels.school} ${overlay.start ?? ""}-${overlay.end ?? ""}`.trim();
  }

  if (overlay.mode === "BETWEEN") {
    return `${overlay.start ?? ""}-${overlay.end ?? ""}`.trim();
  }

  if (
    overlay.mode === "OFF" ||
    overlay.mode === "UNAVAILABLE"
  ) {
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

export function buildAvailabilityCommunicationText(
  input: BuildAvailabilityCommunicationTextInput
): string {
  const {
    rows,
    labels,
    locale = "en-SG",
  } = input;

  const lines: string[] = [];
const firstDate =
  rows[0]?.days?.[0]?.date;

if (firstDate) {
  const formattedWeekStart = new Date(firstDate)
    .toLocaleDateString(locale, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  lines.push(
    `Availability — Week of ${formattedWeekStart}`
  );

  lines.push("");
}
  rows.forEach((row) => {
    const normalizedWorkerId = row.worker.id
    .trim()
    .toUpperCase();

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

      const weekday = formatWeekday(
        day.date,
        locale
      );

      const value = buildAvailabilityValue({
        overlay,
        labels,
      });

      lines.push(`${weekday} - ${value}`);
    });

    lines.push("");
  });

  return lines.join("\n").trim();
}