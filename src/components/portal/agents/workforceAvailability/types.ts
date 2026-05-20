export type AvailabilityMode =
  | "ALL_DAY"
  | "AFTER"
  | "BEFORE"
  | "BETWEEN"
  | "OFF"
  | "UNAVAILABLE"
  | "NEED_HELP"
  | "LEAVE"
  | "HALF_DAY_AM"
  | "HALF_DAY_PM"
  | "NO_PAY_LEAVE"
  | "HALF_DAY_NO_PAY_AM"
  | "HALF_DAY_NO_PAY_PM"
  | "OFF_IN_LIEU"
  | "PUBLIC_HOLIDAY_OFF";

export type AvailabilityEntry = {
  date: string;

  availability_mode: AvailabilityMode;

  start_time?: string;
  end_time?: string;

  note?: string;
};