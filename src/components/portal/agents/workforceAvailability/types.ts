export type AvailabilityMode =
  | "ALL_DAY"
  | "AFTER"
  | "BEFORE"
  | "BETWEEN"
  | "OFF"
  | "NEED_HELP";
export type AvailabilityEntry = {
  date: string;

  availability_mode: AvailabilityMode;

  start_time?: string;
  end_time?: string;

  note?: string;
};