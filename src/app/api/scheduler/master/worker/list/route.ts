/* ======================================================================
   src/app/api/scheduler/master/worker/list/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Worker list API for Scheduler Master Data.

   This route provides:
   - tenant-scoped worker listing
   - worker-only resource loading
   - normalized response shape for SchedulerWorkersTab
   - source-of-truth read path for worker CRUD UI

   DESIGN PRINCIPLES
   ----------------------------------------------------------------------
   - gateway-free within Next route
   - direct DynamoDB read via server-side route
   - additive-only
   - keep /api/scheduler/master intact
   - worker resource should be independently queryable

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-04
   - ✅ ADD: worker list route
   - ✅ ADD: tenant-aware table selection
   - ✅ ADD: worker normalization for master-data UI
   ====================================================================== */

import { NextRequest, NextResponse } from "next/server";
import {
    DynamoDBClient,
} from "@aws-sdk/client-dynamodb";
import {
    DynamoDBDocumentClient,
    QueryCommand,
} from "@aws-sdk/lib-dynamodb";

type RawWorkerItem = {
    pk?: string;
    sk?: string;
    entity_type?: string;

    worker_id?: string;
    worker_code?: string;
    name?: string;
    worker_person_name?: string;
    worker_type?: string;
    employment_type?: string;

    preferred_location?: string;
    preferred_locations?: string[];
    skills?: string[];

    phone?: string;
    active?: boolean;
    employer?: string;
    permit_type?: string;
    payment_type?: string;
    remark?: string;
    school?: string;

    planning_label?: string;
    worker_display_label?: string;

    workerId?: string;
    workerCode?: string;
    workerName?: string;
    employmentType?: string;
    preferredLocation?: string;
    preferredLocations?: string[];
    workerDisplayLabel?: string;
};

type WorkerListResponseItem = {
    worker_id: string;
    worker_code: string;
    name: string;
    worker_type: string;
    preferred_location: string;
    preferred_locations: string[];
    skills: string[];
    phone: string;
    active: boolean;
    employer: string;
    permit_type: string;
    payment_type: string;
    remark: string;
    school: string;
    planning_label: string;
    worker_display_label: string;
    workerId: string;
    workerCode: string;
    workerName: string;
    employmentType: string;
    preferredLocation: string;
    preferredLocations: string[];
    workerDisplayLabel: string;
};

type WorkerListApiResponse = {
    ok: boolean;
    tenant_id?: string;
    count?: number;
    items?: WorkerListResponseItem[];
    reason?: string;
};

const dynamoClient = new DynamoDBClient({
    region:
        process.env.AWS_REGION ||
        process.env.NEXT_AWS_REGION ||
        process.env.AWS_DEFAULT_REGION ||
        "ap-southeast-1",
});

const docClient = DynamoDBDocumentClient.from(dynamoClient, {
    marshallOptions: {
        removeUndefinedValues: true,
    },
});

function resolveMasterTableName(tenantId: string): string {
    const normalizedTenant = tenantId.trim().toLowerCase();

    if (normalizedTenant === "infinix") {
        return (
            process.env.AX_SCHEDULER_MASTER_STAGING ||
            "AX_SCHEDULER_MASTER_STAGING"
        );
    }

    return process.env.AX_SCHEDULER_MASTER || "AX_SCHEDULER_MASTER";
}

function normalizeWorkerTypeForUi(value?: string): string {
    const normalized = (value ?? "").trim().toLowerCase();

    if (normalized === "full_time" || normalized === "ft") return "FT";
    if (normalized === "part_time" || normalized === "pt") return "PT";

    return value?.trim() || "";
}

function toStringArray(value: unknown): string[] {
    if (!Array.isArray(value)) return [];
    return value
        .map((item) => (typeof item === "string" ? item.trim() : ""))
        .filter(Boolean);
}

function normalizeWorkerItem(item: RawWorkerItem): WorkerListResponseItem | null {
    const workerId = (item.worker_id || item.workerId || "").trim();
    const workerCode = (item.worker_code || item.workerCode || "").trim();
    const workerName = (
        item.workerName ||
        item.name ||
        item.worker_person_name ||
        ""
    ).trim();

    const workerType = (
        item.worker_type ||
        item.employmentType ||
        item.employment_type ||
        ""
    ).trim();

    if (!workerId) return null;

    const preferredLocation = (
        item.preferred_location ||
        item.preferredLocation ||
        ""
    ).trim();

    const preferredLocations = toStringArray(
        item.preferred_locations || item.preferredLocations || []
    );

    const skills = toStringArray(item.skills || []);

    const active =
        typeof item.active === "boolean"
            ? item.active
            : true;

    const employer = (item.employer || "").trim();
    const permitType = (item.permit_type || "").trim();
    const paymentType = (item.payment_type || "").trim();
    const remark = (item.remark || "").trim();
    const school = (item.school || "").trim();
    const planningLabel = (item.planning_label || "").trim();
    const workerDisplayLabel = (
        item.worker_display_label ||
        item.workerDisplayLabel ||
        item.planning_label ||
        ""
    ).trim();

    const phone = (item.phone || "").trim();

    return {
        worker_id: workerId,
        worker_code: workerCode,
        name: workerName || workerId,
        worker_type: workerType,
        preferred_location: preferredLocation,
        preferred_locations:
            preferredLocations.length > 0
                ? preferredLocations
                : preferredLocation
                    ? [preferredLocation]
                    : [],
        skills,
        phone,
        active,
        employer,
        permit_type: permitType,
        payment_type: paymentType,
        remark,
        school,
        planning_label: planningLabel,
        worker_display_label: workerDisplayLabel,

        workerId,
        workerCode: workerCode,
        workerName: workerName || workerId,
        employmentType: normalizeWorkerTypeForUi(workerType),
        preferredLocation: preferredLocation,
        preferredLocations:
            preferredLocations.length > 0
                ? preferredLocations
                : preferredLocation
                    ? [preferredLocation]
                    : [],
        workerDisplayLabel: workerDisplayLabel,
    };
}

export async function GET(
    request: NextRequest
): Promise<NextResponse<WorkerListApiResponse>> {
    try {
        const tenantId =
            request.nextUrl.searchParams.get("tenant_id")?.trim() || "";

        if (!tenantId) {
            return NextResponse.json(
                {
                    ok: false,
                    reason: "tenant_id is required.",
                },
                { status: 400 }
            );
        }

        const tableName = resolveMasterTableName(tenantId);
        const pk = `TENANT#${tenantId.trim().toUpperCase()}`;

        const result = await docClient.send(
            new QueryCommand({
                TableName: tableName,
                KeyConditionExpression: "pk = :pk AND begins_with(sk, :skPrefix)",
                ExpressionAttributeValues: {
                    ":pk": pk,
                    ":skPrefix": "WORKER#",
                },
            })
        );

        const rawItems = Array.isArray(result.Items)
            ? (result.Items as RawWorkerItem[])
            : [];

        const dedupedMap = new Map<string, WorkerListResponseItem>();

        for (const raw of rawItems) {
            const normalized = normalizeWorkerItem(raw);
            if (!normalized) continue;

            const existing = dedupedMap.get(normalized.worker_id);

            if (!existing) {
                dedupedMap.set(normalized.worker_id, normalized);
                continue;
            }

            const score = (item: WorkerListResponseItem) =>
                [
                    item.phone,
                    item.employer,
                    item.permit_type,
                    item.payment_type,
                    item.school,
                    item.preferred_location,
                    item.remark,
                ].filter(Boolean).length;

            if (score(normalized) >= score(existing)) {
                dedupedMap.set(normalized.worker_id, normalized);
            }
        }

        const normalizedItems = Array.from(dedupedMap.values()).sort((a, b) =>
            a.name.localeCompare(b.name)
        );

        return NextResponse.json({
            ok: true,
            tenant_id: tenantId,
            count: normalizedItems.length,
            items: normalizedItems,
        });
    } catch (error) {
        const message =
            error instanceof Error
                ? error.message
                : "Failed to load worker list.";

        return NextResponse.json(
            {
                ok: false,
                reason: message,
            },
            { status: 500 }
        );
    }
}