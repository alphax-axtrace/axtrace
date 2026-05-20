export type QuickLoadAvailabilityMode =
  | "ALL_DAY"
  | "AFTER"
  | "BEFORE"
  | "BETWEEN"
  | "UNAVAILABLE"
  | "NEED_HELP"
  | "OFF"
  | "LEAVE";

export type QuickLoadAvailabilityOverlay = {
  workerId: string;
  date: string;

  mode: QuickLoadAvailabilityMode;

  start?: string;
  end?: string;

  label: string;

  durationHours?: number;

  displayType:
    | "standby"
    | "constraint"
    | "unavailable"
    | "warning";
};