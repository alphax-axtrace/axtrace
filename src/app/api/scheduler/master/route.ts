/* ======================================================================
   src/app/api/scheduler/master/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Scheduler master data endpoint for Scheduler Admin.

   This route supports:
   - demo tenant → demo master data
   - real tenant → real master data directly from AX_SCHEDULER_MASTER

   Returned payload shape:
   {
     ok: true,
     tenant_id: "infinix",
     payload: {
       restaurants: [...],
       workers: [...],
       availability: [...],
       shift_requirements: [...]
     }
   }

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-09
   - ✅ ADD: /api/scheduler/master endpoint
   - ✅ ADD: direct DynamoDB read from AX_SCHEDULER_MASTER
   - ✅ ADD: normalize RESTAURANT / WORKER / AVAILABILITY / SHIFT_REQUIREMENT
   - ✅ KEEP: tenant-driven query model using pk = TENANT#<tenant>
   - ✅ KEEP: additive MVP-safe structure for admin master data display

   2026-03-10
   - ✅ ADD: demo tenant path for Scheduler Admin MVP
   - ✅ UPDATE: tenant=demo now returns demo master data
   ====================================================================== */   

import { NextResponse } from "next/server";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
    DynamoDBDocumentClient,
    QueryCommand,
} from "@aws-sdk/lib-dynamodb";
import {
    workers as demoWorkers,
    outlets as demoOutlets,
    contract_requirements as demoContractRequirements,
} from "@/components/scheduler/demo/schedulerDemoData";

type MasterRestaurant = {
    restaurant_id: string;
    name: string;
    location: string;
    priority: string;
    active: boolean;
};

type MasterWorker = {
    worker_id: string;
    name: string;
    worker_type: string;
    skills: string[];
    preferred_locations: string[];
    phone: string;
    active: boolean;
};

type MasterAvailability = {
    worker_id: string;
    date: string;
    available: boolean;
    preferred_shift: string;
};

type MasterShiftRequirement = {
    restaurant_id: string;
    date: string;
    shift: string;
    required_workers: number;
    required_skill: string;
};

type MasterPayload = {
    restaurants: MasterRestaurant[];
    workers: MasterWorker[];
    availability: MasterAvailability[];
    shift_requirements: MasterShiftRequirement[];
};

type MasterApiResponse = {
    ok: boolean;
    tenant_id?: string;
    payload?: MasterPayload;
    reason?: string;
};

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));

const MASTER_TABLE =
    process.env.MASTER_TABLE ||
    process.env.AX_SCHEDULER_MASTER_TABLE ||
    "AX_SCHEDULER_MASTER";

function asString(v: unknown): string {
    return typeof v === "string" ? v.trim() : "";
}

function asBoolean(v: unknown): boolean {
    if (typeof v === "boolean") return v;
    if (typeof v === "string") {
        const s = v.trim().toLowerCase();
        return s === "true" || s === "1" || s === "yes" || s === "y";
    }
    return false;
}

function asNumber(v: unknown): number {
    if (typeof v === "number" && Number.isFinite(v)) return v;
    if (typeof v === "string") {
        const n = Number(v);
        return Number.isFinite(n) ? n : 0;
    }
    return 0;
}

function asStringArray(v: unknown): string[] {
    if (Array.isArray(v)) {
        return v
            .map((x) => (typeof x === "string" ? x.trim() : ""))
            .filter(Boolean);
    }

    if (typeof v === "string") {
        const s = v.trim();
        if (!s) return [];

        try {
            const parsed = JSON.parse(s) as unknown;
            if (Array.isArray(parsed)) {
                return parsed
                    .map((x) => (typeof x === "string" ? x.trim() : ""))
                    .filter(Boolean);
            }
        } catch {
            // ignore
        }

        try {
            const parsed = JSON.parse(s) as Array<Record<string, unknown>>;
            if (Array.isArray(parsed)) {
                return parsed
                    .map((x) => {
                        if (x && typeof x === "object" && typeof x.S === "string") {
                            return x.S.trim();
                        }
                        return "";
                    })
                    .filter(Boolean);
            }
        } catch {
            // ignore
        }

        return s
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean);
    }

    return [];
}

function splitCsvLocations(input: string): string[] {
    return input
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean);
}

function buildDemoMasterPayload(): MasterPayload {
    const restaurants: MasterRestaurant[] = demoOutlets.map((item) => ({
        restaurant_id: asString((item as { id?: string }).id),
        name: asString((item as { name?: string }).name),
        location: asString((item as { zone?: string }).zone),
        priority: "",
        active: true,
    }));

    const workers: MasterWorker[] = demoWorkers.map((item) => ({
        worker_id: asString((item as { id?: string }).id),
        name: asString((item as { name?: string }).name),
        worker_type: asString((item as { type?: string }).type),
        skills: [],
        preferred_locations: splitCsvLocations(
            asString((item as { home_zone?: string }).home_zone)
        ),
        phone: "",
        active: true,
    }));

    const availability: MasterAvailability[] = [];

    const shift_requirements: MasterShiftRequirement[] =
        demoContractRequirements.map((item) => {
            const start = asString((item as { start?: string }).start);
            const end = asString((item as { end?: string }).end);
            const combinedShift =
                start && end ? `${start}-${end}` : asString((item as { shift?: string }).shift);

            return {
                restaurant_id: asString((item as { outlet_id?: string }).outlet_id),
                date: String(item.dow ?? "").trim(),
                shift: combinedShift,
                required_workers: asNumber(
                    (item as { required_headcount?: number | string }).required_headcount
                ),
                required_skill: "",
            };
        });

    return {
        restaurants,
        workers,
        availability,
        shift_requirements,
    };
}

async function loadAllTenantItems(
    tenantId: string
): Promise<Record<string, unknown>[]> {
    const pk = `TENANT#${tenantId}`;
    const items: Record<string, unknown>[] = [];

    let lastEvaluatedKey: Record<string, unknown> | undefined = undefined;

    do {
        const resp = await ddb.send(
            new QueryCommand({
                TableName: MASTER_TABLE,
                KeyConditionExpression: "pk = :pk",
                ExpressionAttributeValues: {
                    ":pk": pk,
                },
                ExclusiveStartKey: lastEvaluatedKey,
            })
        );

        const pageItems = Array.isArray(resp.Items)
            ? (resp.Items as Record<string, unknown>[])
            : [];

        items.push(...pageItems);
        lastEvaluatedKey = resp.LastEvaluatedKey as
            | Record<string, unknown>
            | undefined;
    } while (lastEvaluatedKey);

    return items;
}

function normalizeMasterItems(items: Record<string, unknown>[]): MasterPayload {
    const restaurants: MasterRestaurant[] = [];
    const workers: MasterWorker[] = [];
    const availability: MasterAvailability[] = [];
    const shift_requirements: MasterShiftRequirement[] = [];

    for (const item of items) {
        const entityType = asString(item.entity_type);

        if (entityType === "RESTAURANT") {
            restaurants.push({
                restaurant_id: asString(item.restaurant_id),
                name: asString(item.name),
                location: asString(item.location),
                priority: asString(item.priority),
                active: asBoolean(item.active),
            });
            continue;
        }

        if (entityType === "WORKER") {
            workers.push({
                worker_id: asString(item.worker_id),
                name: asString(item.name),
                worker_type: asString(item.worker_type),
                skills: asStringArray(item.skills),
                preferred_locations: asStringArray(item.preferred_locations),
                phone: asString(item.phone),
                active: asBoolean(item.active),
            });
            continue;
        }

        if (entityType === "AVAILABILITY") {
            availability.push({
                worker_id: asString(item.worker_id),
                date: asString(item.date),
                available: asBoolean(item.available),
                preferred_shift: asString(item.preferred_shift),
            });
            continue;
        }

        if (entityType === "SHIFT_REQUIREMENT") {
            shift_requirements.push({
                restaurant_id: asString(item.restaurant_id),
                date: asString(item.date),
                shift: asString(item.shift),
                required_workers: asNumber(item.required_workers),
                required_skill: asString(item.required_skill),
            });
        }
    }

    return {
        restaurants,
        workers,
        availability,
        shift_requirements,
    };
}

export async function GET(req: Request) {
    try {
        const url = new URL(req.url);
        const tenantId = (url.searchParams.get("tenant_id") || "")
            .trim()
            .toLowerCase();

        if (!tenantId) {
            return NextResponse.json(
                {
                    ok: false,
                    reason: "tenant_id is required",
                } satisfies MasterApiResponse,
                { status: 400 }
            );
        }

        if (tenantId === "demo") {
            return NextResponse.json({
                ok: true,
                tenant_id: tenantId,
                payload: buildDemoMasterPayload(),
            } satisfies MasterApiResponse);
        }

        const items = await loadAllTenantItems(tenantId);
        const payload = normalizeMasterItems(items);

        return NextResponse.json({
            ok: true,
            tenant_id: tenantId,
            payload,
        } satisfies MasterApiResponse);
    } catch (err: unknown) {
        const message =
            err instanceof Error ? err.message : "Failed to load scheduler master data.";

        return NextResponse.json(
            {
                ok: false,
                reason: message,
            } satisfies MasterApiResponse,
            { status: 500 }
        );
    }
}