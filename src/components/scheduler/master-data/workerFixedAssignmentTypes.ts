export type AssignmentDay =
  | "MON"
  | "TUE"
  | "WED"
  | "THU"
  | "FRI"
  | "SAT"
  | "SUN"
  | "PH"
  | "EPH";

export type FixedAssignmentSource = "OUTLET_REQUIREMENT" | "MANUAL";

export type FixedAssignmentSlot = {
  locationId: string;
  locationLabel?: string;

  assignmentSource?: FixedAssignmentSource;
  requirementId?: string;

  startTime: string;
  endTime: string;
  days: AssignmentDay[];
  skill?: string;
};