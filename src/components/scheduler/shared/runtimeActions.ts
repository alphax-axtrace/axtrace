/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/shared/runtimeActions.ts

   PURPOSE
   ----------------------------------------------------------------------
   Shared Scheduler Runtime Action Engine.

   Centralizes all backend-first runtime mutations and worker/date
   projection patch logic used by both:

   - QuickLoadRoot (Runtime Board)
   - SchedulerWorkspaceView (Plan Board)

   Design Principles:
   - Backend As Source Of Truth
   - No Local Board Mutation
   - No Optimistic Worker Swaps
   - Worker-Date Patch Refresh
   - Reusable Across Plan and Runtime Boards
   - Multi-Tenant Safe
   - No Breaking Changes

   Responsibilities
   ----------------------------------------------------------------------

   patchWorkerDateProjection()
   --------------------------------
   Refresh a single worker/date slice from backend.

   Flow:

   fetchRuntimeRowsForWorkerDate()
   ↓
   toBoardRows()
   ↓
   replaceBoardRowsForWorkerDate()
   ↓
   patch affected worker/date only

   Used by:

   - QuickLoadRoot
   - SchedulerWorkspaceView

   ----------------------------------------------------------------------

   addShiftRuntimeAction()
   --------------------------------

   Backend-first shift creation.

   Flow:

   quickAddSchedulerApi()
   ↓
   patchWorkerDateProjection()

   ----------------------------------------------------------------------

   deleteShiftRuntimeAction()
   --------------------------------

   Backend-first shift deletion.

   Flow:

   deleteSlotSchedulerApi()
   ↓
   patchWorkerDateProjection()

   ----------------------------------------------------------------------

   moveShiftRuntimeAction()
   --------------------------------

   Backend-first shift move.

   Flow:

   quickAddSchedulerApi(target)
   ↓
   deleteSlotSchedulerApi(source)
   ↓
   patch source worker/date
   ↓
   patch target worker/date

   No local board swap logic.

   ======================================================================

   CHANGELOG
   ----------------------------------------------------------------------

   2026-06-04
   - NEW: shared runtime action engine extracted from QuickLoadRoot
   - ADD: patchWorkerDateProjection()
   - ADD: addShiftRuntimeAction()
   - ADD: deleteShiftRuntimeAction()
   - ADD: moveShiftRuntimeAction()
   - MOVE: runtime worker/date patch logic out of QuickLoadRoot
   - MOVE: runtime add/delete/move orchestration into reusable module
   - PREPARE: SchedulerWorkspaceView migration to worker/date patch architecture
   - KEEP: backend APIs unchanged
   - KEEP: boardProjection replacement logic unchanged
   - KEEP: availability patch behaviour unchanged
   - RESULT: Runtime Board and Plan Board can share identical mutation engine

   ARCHITECTURE
   ----------------------------------------------------------------------

   QuickLoadRoot
   └─ runtimeActions.ts

   SchedulerWorkspaceView
   └─ runtimeActions.ts

   Same Engine
   Different UI

   ====================================================================== */
import type { Dispatch, SetStateAction } from "react";

import {
    quickAddSchedulerApi,
    deleteSlotSchedulerApi,
    fetchRuntimeRowsForWorkerDate,
    fetchAvailabilityRowsForWorkerDate,
} from "@/components/scheduler/workspace/api/schedulerWorkspaceApi";

import {
    toBoardRows,
    type SchedulerBoardRow,
} from "@/components/scheduler/shared/boardProjection";

import type { RawAvailabilityEntry } from "@/components/scheduler/quickload/quickLoadAvailabilityTransform";

export type RuntimeReplacementSlice = {
    workerId: string;
    date: string;
    rows: SchedulerBoardRow[];
};

export type AvailabilityReplacementSlice = {
    workerId: string;
    date: string;
    rows: RawAvailabilityEntry[];
};

type PatchWorkerDateProjectionInput = {
    tenantId: string;
    workerId: string;
    date: string;
    patchAvailability?: boolean;
    setRuntimeReplacementSlices?: Dispatch<
        SetStateAction<RuntimeReplacementSlice[]>
    >;
    setAvailabilityReplacementSlices?: React.Dispatch<
        React.SetStateAction<AvailabilityReplacementSlice[]>
    >;
    onRuntimeRowsPatched?: (input: {
        workerId: string;
        date: string;
        rows: SchedulerBoardRow[];
    }) => void;
};

function normalizeAvailabilityMode(value: unknown): string {
    const rawMode = String(value ?? "").trim().toUpperCase();

    if (rawMode === "NO_PAY_LEAVE") return "LEAVE";
    if (rawMode === "FULL_DAY" || rawMode === "AVAILABLE") return "ALL_DAY";

    return rawMode;
}

function extractAvailabilityEntriesForWorkerDate(
    rows: unknown[],
    date: string
): RawAvailabilityEntry[] {
    const entries: RawAvailabilityEntry[] = [];

    for (const row of rows) {
        if (!row || typeof row !== "object") continue;

        const record = row as Record<string, unknown>;

        const workerId = String(
            record.worker_id ?? record.workerId ?? ""
        ).trim();

        const workerName = String(
            record.worker_name ?? record.workerName ?? ""
        ).trim();

        const employmentType = String(
            record.employment_type ?? record.employmentType ?? ""
        ).trim();

        const weekStart = String(
            record.week_start ?? record.weekStart ?? ""
        ).trim();

        const rawEntries = Array.isArray(record.entries)
            ? record.entries
            : Array.isArray(record.availability_entries)
                ? record.availability_entries
                : Array.isArray(record.availability_rows)
                    ? record.availability_rows
                    : [];

        if (rawEntries.length > 0) {
            for (const rawEntry of rawEntries) {
                if (!rawEntry || typeof rawEntry !== "object") continue;

                const entry = rawEntry as Record<string, unknown>;
                const entryDate = String(entry.date ?? "").trim();

                if (entryDate !== date) continue;

                entries.push({
                    ...entry,
                    worker_id: String(
                        entry.worker_id ?? entry.workerId ?? workerId
                    ).trim(),
                    workerId: String(
                        entry.workerId ?? entry.worker_id ?? workerId
                    ).trim(),
                    worker_name: String(
                        entry.worker_name ?? entry.workerName ?? workerName
                    ).trim(),
                    employment_type: String(
                        entry.employment_type ?? entry.employmentType ?? employmentType
                    ).trim(),
                    week_start: String(
                        entry.week_start ?? entry.weekStart ?? weekStart
                    ).trim(),
                    date: entryDate,
                    availability_mode: normalizeAvailabilityMode(
                        entry.availability_mode ?? entry.mode
                    ),
                    start: entry.start ?? entry.start_time,
                    end: entry.end ?? entry.end_time,
                } as RawAvailabilityEntry);
            }

            continue;
        }

        const rowDate = String(record.date ?? "").trim();

        if (rowDate === date) {
            entries.push({
                ...record,
                worker_id: workerId,
                workerId,
                worker_name: workerName,
                employment_type: employmentType,
                week_start: weekStart,
                date: rowDate,
                availability_mode: normalizeAvailabilityMode(
                    record.availability_mode ?? record.mode
                ),
                start: record.start ?? record.start_time,
                end: record.end ?? record.end_time,
            } as RawAvailabilityEntry);
        }
    }

    return entries;
}

export async function patchWorkerDateProjection(
    input: PatchWorkerDateProjectionInput
): Promise<{ ok: boolean; rows: SchedulerBoardRow[] }> {
    if (!input.tenantId || !input.workerId || !input.date) {
        return { ok: false, rows: [] };
    }

    const result = await fetchRuntimeRowsForWorkerDate({
        tenant_id: input.tenantId,
        worker_id: input.workerId,
        date: input.date,
    });

    if (!result.ok) {
        return { ok: false, rows: [] };
    }

    const replacementRows = toBoardRows(
        result.items as SchedulerBoardRow[]
    );

    input.setRuntimeReplacementSlices?.((current) => {
        const otherSlices = current.filter(
            (slice) =>
                !(
                    slice.workerId === input.workerId &&
                    slice.date === input.date
                )
        );

        return [
            ...otherSlices,
            {
                workerId: input.workerId,
                date: input.date,
                rows: replacementRows,
            },
        ];
    });

    input.onRuntimeRowsPatched?.({
        workerId: input.workerId,
        date: input.date,
        rows: replacementRows,
    });

    const shouldPatchAvailability =
        input.patchAvailability === true &&
        input.workerId !== "MISC_CREW" &&
        !!input.setAvailabilityReplacementSlices;

    if (shouldPatchAvailability) {
        try {
            const availabilityResult =
                await fetchAvailabilityRowsForWorkerDate({
                    tenant_id: input.tenantId,
                    worker_id: input.workerId,
                    date: input.date,
                });

            if (availabilityResult.ok) {
                const replacementAvailability =
                    extractAvailabilityEntriesForWorkerDate(
                        availabilityResult.items ?? [],
                        input.date
                    );

                input.setAvailabilityReplacementSlices?.((current) => {
                    const otherSlices = current.filter(
                        (slice) =>
                            !(
                                slice.workerId === input.workerId &&
                                slice.date === input.date
                            )
                    );

                    return [
                        ...otherSlices,
                        {
                            workerId: input.workerId,
                            date: input.date,
                            rows: replacementAvailability,
                        },
                    ];
                });
            }
        } catch (error) {
            console.warn(
                "[runtimeActions] availability patch skipped after runtime refresh",
                error
            );
        }
    }

    return { ok: true, rows: replacementRows };
}

export async function deleteShiftRuntimeAction(input: {
    tenantId: string;
    shiftId: string;
    workerId: string;
    date: string;
    actor?: string;
    deleteReason?: string;
    patch: Omit<
        PatchWorkerDateProjectionInput,
        "tenantId" | "workerId" | "date"
    >;
}): Promise<{ ok: boolean }> {
    if (!input.tenantId || !input.shiftId) {
        return { ok: false };
    }

    const result = await deleteSlotSchedulerApi({
        tenant_id: input.tenantId,
        slot_id: input.shiftId,
        actor: input.actor ?? "runtime_workspace",
        delete_reason: input.deleteReason ?? "runtime_quick_delete",
        start_date: input.date,
        end_date: input.date,
    });

    if (!result.ok) {
        return { ok: false };
    }

    await patchWorkerDateProjection({
        tenantId: input.tenantId,
        workerId: input.workerId,
        date: input.date,
        patchAvailability: false,
        ...input.patch,
    });

    return { ok: true };
}

export type RuntimeQuickAddMode = "shift" | "off" | "discipline_issue";

export async function addShiftRuntimeAction(input: {
    tenantId: string;
    date: string;
    workerId: string;
    workerName: string;
    mode: RuntimeQuickAddMode;
    category: string;
    outletId: string;
    outletName: string;
    start: string;
    end: string;
    remarks?: string;
    patch: Omit<
        PatchWorkerDateProjectionInput,
        "tenantId" | "workerId" | "date"
    >;
}): Promise<{ ok: boolean }> {
    if (!input.tenantId || !input.workerId || !input.date) {
        return { ok: false };
    }

    const result = await quickAddSchedulerApi({
        tenant_id: input.tenantId,
        date: input.date,
        worker_id: input.workerId,
        worker_name: input.workerName,
        worker_label: `${input.workerId} — ${input.workerName}`,
        mode: input.mode,
        category: input.category,
        outlet_id: input.outletId,
        outlet_name: input.outletName,
        start: input.start,
        end: input.end,
        remarks: input.remarks,
    });

    if (!result.ok) {
        return { ok: false };
    }

    await patchWorkerDateProjection({
        tenantId: input.tenantId,
        workerId: input.workerId,
        date: input.date,
        patchAvailability: false,
        ...input.patch,
    });

    return { ok: true };
}

export async function moveShiftRuntimeAction(input: {
    tenantId: string;
    sourceShiftId: string;
    sourceWorkerId: string;
    sourceDate: string;
    targetWorkerId: string;
    targetWorkerName: string;
    targetDate: string;
    category: string;
    outletId: string;
    outletName: string;
    start: string;
    end: string;
    remarks?: string;
    actor?: string;
    deleteReason?: string;
    patch: Omit<
        PatchWorkerDateProjectionInput,
        "tenantId" | "workerId" | "date"
    >;
}): Promise<{ ok: boolean }> {
    if (
        !input.tenantId ||
        !input.sourceShiftId ||
        !input.sourceWorkerId ||
        !input.sourceDate ||
        !input.targetWorkerId ||
        !input.targetDate
    ) {
        return { ok: false };
    }

    const addResult = await quickAddSchedulerApi({
        tenant_id: input.tenantId,
        date: input.targetDate,
        worker_id: input.targetWorkerId,
        worker_name: input.targetWorkerName,
        worker_label: `${input.targetWorkerId} — ${input.targetWorkerName}`,
        mode: "shift",
        category: input.category,
        outlet_id: input.outletId,
        outlet_name: input.outletName,
        start: input.start,
        end: input.end,
        remarks: input.remarks,
    });

    if (!addResult.ok) {
        return { ok: false };
    }

    const deleteResult = await deleteSlotSchedulerApi({
        tenant_id: input.tenantId,
        slot_id: input.sourceShiftId,
        actor: input.actor ?? "runtime_cut_paste",
        delete_reason: input.deleteReason ?? "runtime_cut_paste",
        start_date: input.sourceDate,
        end_date: input.sourceDate,
    });

    if (!deleteResult.ok) {
        return { ok: false };
    }

    await Promise.all([
        patchWorkerDateProjection({
            tenantId: input.tenantId,
            workerId: input.sourceWorkerId,
            date: input.sourceDate,
            patchAvailability: false,
            ...input.patch,
        }),
        patchWorkerDateProjection({
            tenantId: input.tenantId,
            workerId: input.targetWorkerId,
            date: input.targetDate,
            patchAvailability: false,
            ...input.patch,
        }),
    ]);

    return { ok: true };
}