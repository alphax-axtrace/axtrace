// src/components/scheduler/shared/recommendationEngine.ts

import type {
  MoveRecommendation,
  MoveRecommendationMap,
  MoveRecommendationTier,
  QuickLoadShift,
  QuickLoadWorkerWeekRow,
} from "@/components/scheduler/quickload/types";
import type { QuickLoadAvailabilityOverlay } from "@/components/scheduler/quickload/availabilityTypes";

type ScoreMoveTargetsInput = {
  selectedShift: QuickLoadShift;
  rows: QuickLoadWorkerWeekRow[];
  targetDate: string;
};

function normalize(value?: string): string {
  return (value || "").trim().toUpperCase();
}

function toMinutes(value?: string): number | null {
  if (!value) return null;

  const [hourText, minuteText] = value.split(":");
  const hour = Number(hourText);
  const minute = Number(minuteText);

  if (!Number.isFinite(hour) || !Number.isFinite(minute)) {
    return null;
  }

  return hour * 60 + minute;
}

function hasTimeOverlap(input: {
  aStart?: string;
  aEnd?: string;
  bStart?: string;
  bEnd?: string;
}): boolean {
  const aStart = toMinutes(input.aStart);
  const aEnd = toMinutes(input.aEnd);
  const bStart = toMinutes(input.bStart);
  const bEnd = toMinutes(input.bEnd);

  if (
    aStart === null ||
    aEnd === null ||
    bStart === null ||
    bEnd === null
  ) {
    return false;
  }

  return aStart < bEnd && bStart < aEnd;
}

function isConflictAvailability(input: {
  overlay: QuickLoadAvailabilityOverlay;
  shiftStart?: string;
  shiftEnd?: string;
}): boolean {
  const overlay = input.overlay;

  const label = normalize(overlay.label);

  const isHardBlock =
    overlay.mode === "UNAVAILABLE" ||
    overlay.mode === "OFF" ||
    overlay.mode === "LEAVE" ||
    overlay.displayType === "unavailable";

  if (isHardBlock) {
    return true;
  }

  const isSchoolConstraint =
    label.includes("SCHOOL") ||
    overlay.displayType === "constraint";

  if (!isSchoolConstraint) {
    return false;
  }

  return hasTimeOverlap({
    aStart: input.shiftStart,
    aEnd: input.shiftEnd,
    bStart: overlay.start,
    bEnd: overlay.end,
  });
}

function availabilityFitsShift(input: {
  overlay: QuickLoadAvailabilityOverlay;
  shiftStart?: string;
  shiftEnd?: string;
}): boolean {
  const shiftStart = toMinutes(input.shiftStart);
  const shiftEnd = toMinutes(input.shiftEnd);
  const overlayStart = toMinutes(input.overlay.start);
  const overlayEnd = toMinutes(input.overlay.end);

  if (shiftStart === null || shiftEnd === null) {
    return false;
  }

  if (input.overlay.mode === "ALL_DAY") {
    return true;
  }

  if (input.overlay.mode === "AFTER") {
    return overlayStart !== null && shiftStart >= overlayStart;
  }

  if (input.overlay.mode === "BEFORE") {
    return overlayEnd !== null && shiftEnd <= overlayEnd;
  }

  if (input.overlay.mode === "BETWEEN") {
    return (
      overlayStart !== null &&
      overlayEnd !== null &&
      shiftStart >= overlayStart &&
      shiftEnd <= overlayEnd
    );
  }

  return false;
}

function isPartialAvailability(input: {
  overlay: QuickLoadAvailabilityOverlay;
  shiftStart?: string;
  shiftEnd?: string;
}): boolean {
if (
  isConflictAvailability({
    overlay: input.overlay,
    shiftStart: input.shiftStart,
    shiftEnd: input.shiftEnd,
  })
) {
  return false;
}

  const shiftStart = toMinutes(input.shiftStart);
  const shiftEnd = toMinutes(input.shiftEnd);
  const overlayStart = toMinutes(input.overlay.start);
  const overlayEnd = toMinutes(input.overlay.end);

  if (
    shiftStart === null ||
    shiftEnd === null ||
    overlayStart === null ||
    overlayEnd === null
  ) {
    return false;
  }

  return shiftStart < overlayEnd && overlayStart < shiftEnd;
}

function isFloaterWorker(row: QuickLoadWorkerWeekRow): boolean {
  const workerId = normalize(row.worker.id);
  const workerName = normalize(row.worker.name);
  const workerLabel = normalize(row.worker.label);

  return (
    workerId.includes("FLOAT") ||
    workerName.includes("FLOAT") ||
    workerLabel.includes("FLOAT") ||
    workerId.includes("MISC") ||
    workerName.includes("MISC")
  );
}

function getTier(score: number, hasConflict: boolean): MoveRecommendationTier {
  if (hasConflict || score < 0) return "conflict";
  if (score >= 70) return "best";
  if (score >= 30) return "possible";
  return "neutral";
}

export function getMoveRecommendationKey(input: {
  workerId: string;
  date: string;
}): string {
  return `${input.workerId}#${input.date}`;
}

export function scoreMoveTargets(
  input: ScoreMoveTargetsInput
): MoveRecommendationMap {
  const recommendations: MoveRecommendationMap = {};

  input.rows.forEach((row) => {
    const day = row.days.find((item) => item.date === input.targetDate);

    if (!day) {
      return;
    }

    const reasons: string[] = [];
    let score = 0;

    const availability = day.availability ?? [];
    const shifts = day.shifts ?? [];

const hasBlockingAvailability = availability.some((overlay) =>
  isConflictAvailability({
    overlay,
    shiftStart: input.selectedShift.start,
    shiftEnd: input.selectedShift.end,
  })
);

    const hasOverlappingShift = shifts.some((shift) => {
      if (shift.id === input.selectedShift.id) {
        return false;
      }

      return hasTimeOverlap({
        aStart: input.selectedShift.start,
        aEnd: input.selectedShift.end,
        bStart: shift.start,
        bEnd: shift.end,
      });
    });

    const hasExactAvailability = availability.some((overlay) =>
      availabilityFitsShift({
        overlay,
        shiftStart: input.selectedShift.start,
        shiftEnd: input.selectedShift.end,
      })
    );

    const hasPartialAvailability = availability.some((overlay) =>
      isPartialAvailability({
        overlay,
        shiftStart: input.selectedShift.start,
        shiftEnd: input.selectedShift.end,
      })
    );

    const isFloater = isFloaterWorker(row);
    const isFullTime = row.worker.workerType === "full_time";
    const isPartTime = row.worker.workerType === "part_time";

    if (hasExactAvailability) {
      score += 40;
      reasons.push("Available for shift window");
    } else if (hasPartialAvailability) {
      score += 20;
      reasons.push("Partially available");
    }

    if (shifts.length === 0) {
      score += 30;
      reasons.push("No existing shift on this date");
    }

    if (isFloater) {
      score += 20;
      reasons.push("Floater / flexible worker");
    } else if (isFullTime) {
      score += 12;
      reasons.push("Full-time worker");
    } else if (isPartTime) {
      score += 8;
      reasons.push("Part-time worker");
    }

    if (hasOverlappingShift) {
      score -= 60;
      reasons.push("Overlapping existing shift");
    }

    if (hasBlockingAvailability) {
      score -= 100;
      reasons.push("Availability conflict");
    }

    const hasConflict = hasOverlappingShift || hasBlockingAvailability;

    const tier = getTier(score, hasConflict);

    recommendations[
      getMoveRecommendationKey({
        workerId: row.worker.id,
        date: input.targetDate,
      })
    ] = {
      workerId: row.worker.id,
      date: input.targetDate,
      tier,
      score,
      reasons,
      hasConflict,
      isFloater,
      isAvailable: hasExactAvailability,
    };
  });

  return recommendations;
}