// src/components/scheduler/quickload/types.ts
import type { QuickLoadAvailabilityOverlay } from "./availabilityTypes";

export type QuickLoadPeriodMode = "week" | "month" | "year" | "custom";
export type QuickLoadGroupBy = "worker" | "outlet";

export type QuickLoadWorker = {
  id: string;
  name: string;
  label: string;
  workerType: string;
  active: boolean;
  preferredLanguage?: string;
  preferred_language?: string;

  workerCode?: string;
  employmentType?: string;
  assignmentMode?: "FIXED" | "FLOATER" | string;
  permitType?: string;
  school?: string;
  employer?: string;
  address?: string;
  referral?: string;
  paymentType?: string;
  preferredLocation?: string;
  preferredLocations?: string[];
  skills?: string[];
  searchText?: string;
  displayParts?: string[];
};

export type QuickLoadOutlet = {
  id: string;
  name: string;
  shortCode: string;
  zone?: string;

  service_start_date?: string;
  service_end_date?: string;

  // Backward / gateway compatibility
  serviceStartDate?: string;
  serviceEndDate?: string;
};

export type QuickLoadShiftStatus = "ASSIGNED" | "UNASSIGNED" | string;

export type QuickLoadShift = {
  id: string;
  original_slot_id?: string;
  pk?: string;
  sk?: string;
  source_pk?: string;
  source_sk?: string;

  confirmation_status?: "CONFIRMED" | "NOT_CONFIRMED";
  updated_by?: string;
  date: string;
  outletId: string;
  outletName: string;
  outletShortCode: string;
  workerId: string;
  workerName: string;
  shift: string;
  start: string;
  end: string;
  durationHours: number;
  status: QuickLoadShiftStatus;

  remarks?: string;

  payRate?: number;
  payRateSource?: string;

  isOff: boolean;
  isClosed: boolean;
};

export type QuickLoadSelectionMode = "none" | "select";

export type QuickLoadBulkAction =
  | "confirm"
  | "not_confirmed"
  | "delete"
  | "move"
  | "edit";

export type QuickLoadSelectedShift = {
  shift: QuickLoadShift;
  workerId: string;
  workerName: string;
  date: string;
};

export type QuickLoadBulkEditPatch = {
  confirmation_status?: "CONFIRMED" | "NOT_CONFIRMED";
  remarks?: string;
  payRate?: number;
  clearPayRate?: boolean;
};
export type QuickLoadBulkEditConfirmationStatus =
  | "KEEP"
  | "CONFIRMED"
  | "NOT_CONFIRMED";

export type QuickLoadBulkEditDraft = {
  updateCategory: boolean;
  category: "SHIFT" | "STANDBY" | "SCHOOL" | "OFF" | "DISCIPLINE_ISSUE";

  updateWorker: boolean;
  workerId: string;
  workerName: string;

  updateOutlet: boolean;
  outletId: string;
  outletName: string;

  updateStartTime: boolean;
  startTime: string;

  updateEndTime: boolean;
  endTime: string;

  updateRemarks: boolean;
  remarks: string;
  clearRemarks: boolean;

  updatePayRate: boolean;
  payRate: string;
  clearPayRate: boolean;

  updateConfirmationStatus: boolean;
  confirmationStatus: QuickLoadBulkEditConfirmationStatus;
};

export type QuickLoadBulkOperationResult = {
  shiftId: string;
  ok: boolean;
  reason?: string;
};

export type QuickLoadWorkerDay = {
  date: string;
  shifts: QuickLoadShift[];
  availability?: QuickLoadAvailabilityOverlay[];
};

export type QuickLoadWorkerMonthRow = {
  worker: QuickLoadWorker;
  days: QuickLoadWorkerDay[];
  totalShifts: number;
  totalHours: number;
};

export type QuickLoadWorkerWeekRow = {
  worker: QuickLoadWorker;
  days: QuickLoadWorkerDay[];
  totalShifts: number;
  totalHours: number;
};

export type QuickLoadState = {
  workers: QuickLoadWorker[];
  outlets: QuickLoadOutlet[];
  shifts: QuickLoadShift[];
  outletGroups: QuickLoadOutletGroup[];
};
export type QuickLoadOutletGroup = {
  company: string; // IFM
  brands: {
    brand: string; // KATSUAN
    outletIds: string[];
  }[];
};
export type QuickLoadEmploymentFilter = "all" | "full_time" | "part_time";

export type QuickLoadFilters = {
  periodMode: QuickLoadPeriodMode;
  groupBy: QuickLoadGroupBy;

  // ✅ CHANGED TO MULTI-SELECT
  workerIds: string[];
  outletIds: string[];

  year: number;
  month: number;
  weekStartDate: string;

  customStartDate?: string;
  customEndDate?: string;
  showMisc?: boolean;
  showAvailability?: boolean;
  responseFilter?: "all" | "responded" | "no_response";
  employmentFilter?: QuickLoadEmploymentFilter;
  payRateFilter?: string;
  remarksFilter?: string;
};

export type MoveRecommendationTier =
  | "best"
  | "possible"
  | "conflict"
  | "neutral";

export type MoveRecommendation = {
  workerId: string;
  date: string;

  tier: MoveRecommendationTier;

  score: number;

  reasons: string[];

  hasConflict: boolean;

  isFloater?: boolean;

  isAvailable?: boolean;

  isSameOutletSameDay?: boolean;
};

export type MoveRecommendationMap = Record<string, MoveRecommendation>;
