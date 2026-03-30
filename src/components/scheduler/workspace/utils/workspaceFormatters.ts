/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/workspace/utils/workspaceFormatters.ts

   PURPOSE
   ----------------------------------------------------------------------
   Formatting and parsing helpers for Scheduler workspace.
   Includes string normalization, date helpers, and display formatting.

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-30 — Phase 1 (Workspace Refactor: Utils Extraction)
   - ADD: extracted formatting helpers from SchedulerWorkspaceView
   - KEEP: logic unchanged (refactor only)

   ====================================================================== */
import type { JobSlot } from "@/components/scheduler/types";

export function getString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

export function getNum(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function getStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

export function formatDayLabel(value: unknown): string {
  if (typeof value === "number") {
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    return days[value] ?? "";
  }

  if (typeof value === "string") {
    const normalized = value.trim();
    if (!normalized) return "";

    const upper = normalized.toUpperCase();
    const map: Record<string, string> = {
      MON: "Mon",
      MONDAY: "Mon",
      TUE: "Tue",
      TUESDAY: "Tue",
      WED: "Wed",
      WEDNESDAY: "Wed",
      THU: "Thu",
      THURSDAY: "Thu",
      FRI: "Fri",
      FRIDAY: "Fri",
      SAT: "Sat",
      SATURDAY: "Sat",
      SUN: "Sun",
      SUNDAY: "Sun",
    };

    return map[upper] ?? normalized;
  }

  return "";
}

export function parseHourMinutes(value: string): number | null {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;

  const hh = Number(match[1]);
  const mm = Number(match[2]);

  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return null;
  return hh * 60 + mm;
}

export function formatSlotTimeLabel(slot: JobSlot): string {
  const record = slot as unknown as Record<string, unknown>;
  const start = getString(record["start"]) ?? getString(record["start_time"]) ?? "";
  const end = getString(record["end"]) ?? getString(record["end_time"]) ?? "";

  if (start && end) return `${start} - ${end}`;
  if (start) return start;

  return getString(record["shift"]) ?? "Shift";
}

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function fromIsoDate(value: string): Date | null {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  next.setHours(0, 0, 0, 0);
  return next;
}

export function formatAuditTime(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function formatSkipReason(reason: string | undefined): string {
  switch ((reason || "").trim().toLowerCase()) {
    case "missing_phone":
      return "Missing phone number";
    case "already_dispatched":
      return "Already dispatched";
    default:
      return reason || "Skipped";
  }
}