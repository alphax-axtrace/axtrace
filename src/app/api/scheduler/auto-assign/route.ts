/* ======================================================================
   src/app/api/scheduler/auto-assign/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Scheduler auto-assign endpoint for Scheduler Workspace.

   This route moves auto-assignment execution from frontend-local logic
   to backend API execution for safer MVP control.

   Current MVP behavior:
   - accepts tenant-aware scheduler state + policy
   - runs assignSchedulerV1 on backend
   - preserves existing assignment behavior and response contract
   - returns updated slots / insights / assignedHoursByWorker
   - creates a safe backend insertion point for future AI fallback

   IMPORTANT
   ----------------------------------------------------------------------
   - This route does NOT change assignSchedulerV1 logic
   - This route keeps deterministic scheduler as the primary engine
   - AI fallback is feature-flagged and safe to disable
   - Dify fallback applies to the first UNASSIGNED slot only (MVP scope)
   - Dify output is validated locally before assignment
   - Backward-compatible with current workspace state structure

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-18
   - ✅ ADD: /api/scheduler/auto-assign endpoint
   - ✅ ADD: backend wrapper around assignSchedulerV1
   - ✅ ADD: tenant-aware request handling for scheduler workspace
   - ✅ ADD: request validation for state and policy
   - ✅ KEEP: existing deterministic assignment logic unchanged
   - ✅ KEEP: assignSchedulerV1 execution isolated from UI layer
   - ✅ SAFE: prepares minimal backend integration point for future Dify fallback
   - ✅ ADD: feature-flagged AI fallback insertion point after assignSchedulerV1
   - ✅ ADD: applyDifyFallback skeleton for first UNASSIGNED slot only
   - ✅ KEEP: deterministic scheduler remains primary assignment engine
   - ✅ SAFE: no behavior change when fallback feature flag is disabled
   - ✅ ADD: Dify workflow call for AI fallback recommendation
   - ✅ ADD: first-UNASSIGNED-slot fallback flow (MVP only)
   - ✅ ADD: local validation to ensure Dify-selected worker exists in candidate pool
   - ✅ ADD: AI fallback assignment flag on slot after successful recommendation
   - ✅ SAFE: no fallback assignment occurs when Dify config is missing or response is invalid
   ====================================================================== */

import { NextResponse } from "next/server";
import { assignSchedulerV1 } from "@/components/scheduler/engine/assignSchedulerV1";
import type {
    SchedulerPolicy,
    SchedulerState,
    JobSlot,
} from "@/components/scheduler/types";

const ENABLE_DIFY_FALLBACK =
    process.env.NEXT_PUBLIC_ENABLE_DIFY_FALLBACK === "true";

type AutoAssignRequest = {
    tenant_id?: string;
    state?: SchedulerState;
    policy?: SchedulerPolicy;
};

type AutoAssignResponse = {
    ok: boolean;
    tenant_id?: string;
    slots?: JobSlot[];
    insights?: SchedulerState["insights"];
    assignedHoursByWorker?: Record<string, number>;
    reason?: string;
};

type DifyFallbackCandidateWorker = {
    worker_id: string;
    name: string;
    type: string;
    assigned_hours_week: number;
};

type DifyFallbackInput = {
    tenant_id: string;
    slot: {
        slot_id: string;
        date: string;
        outlet_id: string;
        start: string;
        end: string;
        shift: string;
    };
    candidate_workers: DifyFallbackCandidateWorker[];
    goal: string;
};

async function fetchDifyRecommendedWorker(
    input: DifyFallbackInput
): Promise<string | null> {
    const baseUrl = (process.env.DIFY_BASE_URL || "").trim();
    const apiKey = (process.env.DIFY_API_KEY || "").trim();

    if (!baseUrl || !apiKey) {
        console.warn("[scheduler/auto-assign] Dify config missing");
        return null;
    }

    const workflowUrl = `${baseUrl}/v1/workflows/run`;
    console.log("[scheduler/auto-assign] Dify URL =", workflowUrl);

    const resp = await fetch(workflowUrl, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            inputs: {
                input_json: JSON.stringify(input),
            },
            response_mode: "blocking",
            user: "axtrace-scheduler-fallback",
        }),
    });

    if (!resp.ok) {
        const text = await resp.text();
        console.warn("[scheduler/auto-assign] Dify HTTP error:", text);
        return null;
    }

    const json = (await resp.json()) as Record<string, unknown>;

    const data = json["data"] as Record<string, unknown> | undefined;
    const outputs = data?.["outputs"] as Record<string, unknown> | undefined;

    const recommendedWorkerId =
        typeof outputs?.["recommended_worker_id"] === "string"
            ? outputs["recommended_worker_id"]
            : null;

    return recommendedWorkerId && recommendedWorkerId.trim()
        ? recommendedWorkerId.trim()
        : null;
}

async function applyDifyFallback(args: {
    result: {
        slots: JobSlot[];
        insights: SchedulerState["insights"];
        assignedHoursByWorker: Record<string, number>;
    };
    state: SchedulerState;
    policy: SchedulerPolicy;
    tenantId: string;
}): Promise<void> {
    const { result, state, policy, tenantId } = args;

    const targetSlot = result.slots.find(
        (slot) => slot.status === "UNASSIGNED"
    );

    if (!targetSlot) {
        return;
    }

    const candidateWorkers = state.workers
        .filter((worker) => {
            return typeof worker?.id === "string" && worker.id.trim().length > 0;
        })
        .slice(0, 5)
        .map((worker) => {
            const workerRecord = worker as unknown as Record<string, unknown>;

            const workerType =
                typeof workerRecord["type"] === "string"
                    ? workerRecord["type"]
                    : typeof workerRecord["worker_type"] === "string"
                        ? workerRecord["worker_type"]
                        : "";

            return {
                worker_id: worker.id,
                name: worker.name ?? worker.id,
                type: workerType,
                assigned_hours_week: result.assignedHoursByWorker[worker.id] ?? 0,
            };
        });

    const fallbackInput: DifyFallbackInput = {
        tenant_id: tenantId,
        slot: {
            slot_id: targetSlot.id,
            date: targetSlot.date,
            outlet_id: targetSlot.outlet_id,
            start: targetSlot.start,
            end: targetSlot.end,
            shift: targetSlot.shift,
        },
        candidate_workers: candidateWorkers,
        goal: "Pick best worker. Prefer continuity. Do not violate constraints.",
    };

    console.log("DIFY INPUT", JSON.stringify(fallbackInput, null, 2));

    if (candidateWorkers.length === 0) {
        return;
    }

    let recommendedWorkerId: string | null = null;

    try {
        recommendedWorkerId = await fetchDifyRecommendedWorker(fallbackInput);
    } catch (error: unknown) {
        console.warn(
            "[scheduler/auto-assign] Dify fallback failed:",
            error instanceof Error ? error.message : error
        );
        return;
    }

    console.log("DIFY recommended_worker_id =", recommendedWorkerId);

    if (!recommendedWorkerId) {
        return;
    }

    const chosen = candidateWorkers.find(
        (worker) => worker.worker_id === recommendedWorkerId
    );

    if (!chosen) {
        console.warn(
            "[scheduler/auto-assign] Dify returned worker outside candidate pool:",
            recommendedWorkerId
        );
        return;
    }

    const assignedWorker = state.workers.find(
        (worker) => worker.id === chosen.worker_id
    );

    targetSlot.assigned_worker_id = chosen.worker_id;
    targetSlot.assigned_worker_label =
        assignedWorker?.name?.trim()
            ? `${assignedWorker.id} — ${assignedWorker.name}`
            : chosen.worker_id;
    targetSlot.status = "ASSIGNED";
    targetSlot.flags = Array.isArray(targetSlot.flags) ? targetSlot.flags : [];
    targetSlot.flags.push({
        level: "warn",
        reason: "Assigned by AI fallback",
    });

    void policy;
}

export async function POST(req: Request) {
    try {
        const body = (await req.json()) as AutoAssignRequest;

        const tenantId =
            typeof body.tenant_id === "string" && body.tenant_id.trim()
                ? body.tenant_id.trim().toLowerCase()
                : "";

        const state = body.state;
        const policy = body.policy;

        if (!state) {
            return NextResponse.json(
                {
                    ok: false,
                    reason: "state is required",
                } satisfies AutoAssignResponse,
                { status: 400 }
            );
        }

        if (!policy) {
            return NextResponse.json(
                {
                    ok: false,
                    reason: "policy is required",
                } satisfies AutoAssignResponse,
                { status: 400 }
            );
        }

        const inputSlots: JobSlot[] = state.slots.map((slotItem) => ({
            ...slotItem,
            flags: Array.isArray(slotItem.flags) ? slotItem.flags : [],
        }));

        const result = assignSchedulerV1({
            weekLabel: state.week.label,
            weekStart: state.week.week_start,
            outlets: state.outlets,
            workers: state.workers,
            slots: inputSlots,
            policy,
        });

        if (ENABLE_DIFY_FALLBACK) {
            await applyDifyFallback({
                result,
                state,
                policy,
                tenantId,
            });
        }

        return NextResponse.json({
            ok: true,
            tenant_id: tenantId,
            slots: result.slots,
            insights: result.insights,
            assignedHoursByWorker: result.assignedHoursByWorker,
        } satisfies AutoAssignResponse);
    } catch (err: unknown) {
        const message =
            err instanceof Error ? err.message : "Auto assign failed";

        return NextResponse.json(
            {
                ok: false,
                reason: message,
            } satisfies AutoAssignResponse,
            { status: 500 }
        );
    }
}