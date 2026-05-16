export type AvailabilityMode =
  | "ALL_DAY"
  | "AFTER"
  | "BEFORE"
  | "BETWEEN";

export type AvailabilityEntry = {
  date: string;

  availability_mode: AvailabilityMode;

  start_time?: string;
  end_time?: string;

  note?: string;
};