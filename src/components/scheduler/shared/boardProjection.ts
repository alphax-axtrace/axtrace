/* ======================================================================
   src/components/scheduler/shared/boardProjection.ts

   2026-05-27
    - FIX: normalize runtime replacement rows before merging into board state
    - FIX: preserve worker/date identity when runtime edit/delete patch rows are partial
    - KEEP: existing worker-date replacement behavior unchanged

  2026-05-28
   - FIX: restore move recommendation insertion behavior below selected worker row
   - FIX: limit recommended insertion rows to best/possible recommendation tiers
   - FIX: prevent neutral/conflict workers from appearing in recommendation grouping
   - KEEP: MISC CREW pinned at the top of runtime board
   ====================================================================== */

import type {
  MoveRecommendationMap,
  QuickLoadWorkerWeekRow,
} from "@/components/scheduler/quickload/types";
export type SchedulerBoardPrimitive = string | number | boolean | null;

export type SchedulerBoardObject = {
  [key: string]: SchedulerBoardValue;
};

export type SchedulerBoardValue =
  | SchedulerBoardPrimitive
  | SchedulerBoardPrimitive[]
  | SchedulerBoardObject;

export type SchedulerBoardRow = SchedulerBoardObject;

export type SchedulerBoardInput = SchedulerBoardValue | null | undefined;

// const BOARD_ROW_ID_FIELDS = [
//   "id",
//   "sk",
//   "slot_id",
//   "slotId",
//   "assignment_sk",
//   "assignment_sk_v2",
// ] as const;

const BOARD_ROW_ID_FIELDS = ["sk", "source_sk", "id"] as const;

const BOARD_ROW_LEGACY_MATCH_FIELDS = [
  "slot_id",
  "slotId",
  "assignment_sk",
  "assignment_sk_v2",
] as const;

function isBoardRow(value: SchedulerBoardInput): value is SchedulerBoardRow {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function normalizeBoardRow(
  value: SchedulerBoardInput,
): SchedulerBoardRow | null {
  if (!isBoardRow(value)) {
    return null;
  }

  return value;
}

export function appendBoardRow(
  currentRows: SchedulerBoardRow[],
  nextRow: SchedulerBoardInput,
): SchedulerBoardRow[] {
  const normalizedRow = normalizeBoardRow(nextRow);

  if (!normalizedRow) {
    return currentRows;
  }

  return [...currentRows, normalizedRow];
}

export function prependBoardRow(
  currentRows: SchedulerBoardRow[],
  nextRow: SchedulerBoardInput,
): SchedulerBoardRow[] {
  const normalizedRow = normalizeBoardRow(nextRow);

  if (!normalizedRow) {
    return currentRows;
  }

  return [normalizedRow, ...currentRows];
}

function getBoardRowStringField(
  row: SchedulerBoardRow,
  field: string,
): string | null {
  const value = row[field];

  return typeof value === "string" && value.trim() ? value : null;
}

function boardRowMatchesId(row: SchedulerBoardRow, targetId: string): boolean {
  return [...BOARD_ROW_ID_FIELDS, ...BOARD_ROW_LEGACY_MATCH_FIELDS].some(
    (field) => getBoardRowStringField(row, field) === targetId,
  );
}

export function getBoardRowIdentityKeys(row: SchedulerBoardRow): string[] {
  return [...BOARD_ROW_ID_FIELDS, ...BOARD_ROW_LEGACY_MATCH_FIELDS]
    .map((field) => getBoardRowStringField(row, field))
    .filter((id): id is string => Boolean(id));
}

function hasIdentityOverlap(row: SchedulerBoardRow, ids: Set<string>): boolean {
  return getBoardRowIdentityKeys(row).some((id) => ids.has(id));
}

function buildBoardRowBusinessKey(row: SchedulerBoardRow): string {
  return [
    getBoardRowWorkerId(row),
    getBoardRowDate(row),
    getBoardRowStringField(row, "category") ||
    getBoardRowStringField(row, "shift") ||
    "",
    getBoardRowStringField(row, "outlet_id") ||
    getBoardRowStringField(row, "restaurant_id") ||
    "",
    getBoardRowStringField(row, "start") ||
    getBoardRowStringField(row, "start_time") ||
    "",
    getBoardRowStringField(row, "end") ||
    getBoardRowStringField(row, "end_time") ||
    "",
  ].join("||");
}

export function mergeBoardRows(
  baseRows: SchedulerBoardRow[],
  injectedRows: SchedulerBoardRow[],
): SchedulerBoardRow[] {
  const injectedIds = new Set(
    injectedRows.flatMap((row) => getBoardRowIdentityKeys(row)),
  );

  const visibleBaseRows = baseRows.filter(
    (row) => !hasIdentityOverlap(row, injectedIds),
  );

  const baseRowsByBusinessKey = new Map<string, SchedulerBoardRow>();

  for (const row of visibleBaseRows) {
    baseRowsByBusinessKey.set(buildBoardRowBusinessKey(row), row);
  }

  return [...baseRowsByBusinessKey.values(), ...injectedRows];
}

export function toBoardRows(
  values: SchedulerBoardInput | SchedulerBoardValue[] | SchedulerBoardRow[],
): SchedulerBoardRow[] {
  if (!Array.isArray(values)) {
    return [];
  }

  const rows: SchedulerBoardRow[] = [];

  values.forEach((value) => {
    const normalizedRow = normalizeBoardRow(value);

    if (normalizedRow) {
      rows.push(normalizedRow);
    }
  });

  return rows;
}

export function removeBoardRowsById(
  currentRows: SchedulerBoardRow[],
  targetId: string,
): SchedulerBoardRow[] {
  if (!targetId.trim()) {
    return currentRows;
  }

  return currentRows.filter((row) => !boardRowMatchesId(row, targetId));
}

export function removeBoardRowsByIds(
  currentRows: SchedulerBoardRow[],
  targetIds: string[],
): SchedulerBoardRow[] {
  const ids = targetIds.filter((id) => id.trim());

  if (ids.length === 0) {
    return currentRows;
  }

  return currentRows.filter(
    (row) => !ids.some((id) => boardRowMatchesId(row, id)),
  );
}

function isDeletedBoardRow(row: SchedulerBoardRow): boolean {
  return row.is_deleted === true || row.isDeleted === true;
}

export function removeDeletedBoardRows(
  currentRows: SchedulerBoardRow[],
): SchedulerBoardRow[] {
  return currentRows.filter((row) => !isDeletedBoardRow(row));
}

export function projectBoardRows(input: {
  baseRows: SchedulerBoardRow[];
  injectedRows: SchedulerBoardRow[];
  optimisticDeletedRowIds: string[];
}): SchedulerBoardRow[] {
  const mergedRows = mergeBoardRows(input.baseRows, input.injectedRows);
  const visibleRows = removeDeletedBoardRows(mergedRows);
  const projectedRows = removeBoardRowsByIds(
    visibleRows,
    input.optimisticDeletedRowIds,
  );

  return projectedRows;
}

function getBoardRowWorkerId(row: SchedulerBoardRow): string {
  const workerFields = [
    "worker_id",
    "workerId",
    "assigned_worker_id",
    "assignedWorkerId",
    "source_worker_id",
  ];

  for (const field of workerFields) {
    const value = row[field];

    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return "";
}

function getBoardRowDate(row: SchedulerBoardRow): string {
  const dateFields = [
    "date",
    "schedule_date",
    "shift_date",
    "slot_date",
    "work_date",
  ];

  for (const field of dateFields) {
    const value = row[field];

    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return "";
}

export function replaceBoardRowsForWorkerDate(input: {
  currentRows: SchedulerBoardRow[];
  replacementRows: SchedulerBoardRow[];
  workerId: string;
  date: string;
}): SchedulerBoardRow[] {
  const targetWorkerId = input.workerId.trim();
  const targetDate = input.date.trim();

  if (!targetWorkerId || !targetDate) {
    return input.currentRows;
  }

  const replacementRows = input.replacementRows
    .map((row) => normalizeBoardRow(row))
    .filter((row): row is SchedulerBoardRow => Boolean(row))
    .map((row) => ({
      ...row,
      worker_id: getBoardRowWorkerId(row) || targetWorkerId,
      assigned_worker_id:
        typeof row.assigned_worker_id === "string" &&
          row.assigned_worker_id.trim()
          ? row.assigned_worker_id
          : targetWorkerId,
      date: getBoardRowDate(row) || targetDate,
    }));

  const remainingRows = input.currentRows.filter((row) => {
    const rowWorkerId = getBoardRowWorkerId(row);
    const rowDate = getBoardRowDate(row);

    return !(rowWorkerId === targetWorkerId && rowDate === targetDate);
  });

  return [...remainingRows, ...replacementRows];
}

export function isMiscWorkerRow(row: QuickLoadWorkerWeekRow): boolean {
  return (
    row.worker.id === "MISC_CREW" ||
    row.worker.name.trim().toUpperCase() === "MISC CREW"
  );
}

function normalizeWorkerSortValue(value?: string): string {
  return (value ?? "").trim().toUpperCase();
}

function compareRequiredLast(aValue?: string, bValue?: string): number {
  const a = normalizeWorkerSortValue(aValue);
  const b = normalizeWorkerSortValue(bValue);

  if (a && !b) return -1;
  if (!a && b) return 1;
  if (!a && !b) return 0;

  return a.localeCompare(b);
}

function compareRuntimeWorkerRow(
  a: QuickLoadWorkerWeekRow,
  b: QuickLoadWorkerWeekRow,
): number {
  const employerCompare = compareRequiredLast(
    a.worker.employer,
    b.worker.employer,
  );
  if (employerCompare !== 0) return employerCompare;

  const employmentCompare = compareRequiredLast(
    a.worker.employmentType,
    b.worker.employmentType,
  );
  if (employmentCompare !== 0) return employmentCompare;

  const assignmentCompare = compareRequiredLast(
    a.worker.assignmentMode,
    b.worker.assignmentMode,
  );
  if (assignmentCompare !== 0) return assignmentCompare;

  const permitCompare = compareRequiredLast(
    a.worker.permitType,
    b.worker.permitType,
  );
  if (permitCompare !== 0) return permitCompare;

  const nameCompare = compareRequiredLast(a.worker.name, b.worker.name);
  if (nameCompare !== 0) return nameCompare;

  return normalizeWorkerSortValue(a.worker.id).localeCompare(
    normalizeWorkerSortValue(b.worker.id),
  );
}

function sortNormalRuntimeWorkerRows(
  rows: QuickLoadWorkerWeekRow[],
): QuickLoadWorkerWeekRow[] {
  return [...rows].sort(compareRuntimeWorkerRow);
}

export function sortRuntimeWorkerRows(
  rows: QuickLoadWorkerWeekRow[],
  moveRecommendations?: MoveRecommendationMap,
  options?: {
    anchorWorkerId?: string;
    targetDate?: string;
  },
): QuickLoadWorkerWeekRow[] {
  const tierPriority = {
    best: 0,
    possible: 1,
    neutral: 2,
    conflict: 3,
  } as const;

  const miscRows = rows.filter(isMiscWorkerRow);

  const normalRows = rows.filter((row) => !isMiscWorkerRow(row));

  if (
    !moveRecommendations ||
    !options?.anchorWorkerId ||
    !options?.targetDate
  ) {
    return [...miscRows, ...sortNormalRuntimeWorkerRows(normalRows)];
  }

  const getRecommendation = (row: QuickLoadWorkerWeekRow) => {
    return moveRecommendations[`${row.worker.id}#${options.targetDate}`];
  };

  const isSameOutletSameDayRecommendation = (
    row: QuickLoadWorkerWeekRow,
  ): boolean => {
    const recommendation = getRecommendation(row) as
      | (ReturnType<typeof getRecommendation> & {
        isSameOutletSameDay?: boolean;
      })
      | undefined;

    return recommendation?.isSameOutletSameDay === true;
  };

  const anchorRows = normalRows.filter(
    (row) => row.worker.id === options.anchorWorkerId,
  );

  const recommendedRows = normalRows
    .filter((row) => {
      if (row.worker.id === options.anchorWorkerId) {
        return false;
      }

      const recommendation = getRecommendation(row);

      return (
        isSameOutletSameDayRecommendation(row) ||
        recommendation?.tier === "best" ||
        recommendation?.tier === "possible"
      );
    })
    .sort((a, b) => {
      const aRecommendation = getRecommendation(a);
      const bRecommendation = getRecommendation(b);

      const aSameOutletSameDay = isSameOutletSameDayRecommendation(a);
      const bSameOutletSameDay = isSameOutletSameDayRecommendation(b);

      if (aSameOutletSameDay && !bSameOutletSameDay) {
        return -1;
      }

      if (!aSameOutletSameDay && bSameOutletSameDay) {
        return 1;
      }

      const aTier = tierPriority[aRecommendation?.tier ?? "neutral"];
      const bTier = tierPriority[bRecommendation?.tier ?? "neutral"];

      if (aTier !== bTier) {
        return aTier - bTier;
      }

      const aScore = aRecommendation?.score ?? 0;
      const bScore = bRecommendation?.score ?? 0;

      if (aScore !== bScore) {
        return bScore - aScore;
      }

      if (aRecommendation?.isFloater && !bRecommendation?.isFloater) {
        return -1;
      }

      if (!aRecommendation?.isFloater && bRecommendation?.isFloater) {
        return 1;
      }

      return 0;
    });

  const otherRows = normalRows.filter((row) => {
    if (row.worker.id === options.anchorWorkerId) {
      return false;
    }

    const recommendation = getRecommendation(row);

    return !(
      isSameOutletSameDayRecommendation(row) ||
      recommendation?.tier === "best" ||
      recommendation?.tier === "possible"
    );
  });

  return [
    ...miscRows,
    ...anchorRows,
    ...recommendedRows,
    ...sortNormalRuntimeWorkerRows(otherRows),
  ];
}
