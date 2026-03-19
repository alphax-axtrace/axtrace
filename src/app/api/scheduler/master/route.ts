/* ======================================================================
   src/app/api/scheduler/master/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Gateway-first Scheduler master endpoint proxy.

   This route NO LONGER reads DynamoDB directly.
   It forwards the request to the shared AxTrace API Gateway:

     GET {AXTRACE_API_BASE}/scheduler/master

   It also maps the scheduler gateway response into the legacy UI contract:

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
   2026-03-18
   - ✅ BREAKING CHANGE: remove direct DynamoDB read from Next.js route
   - ✅ ADD: gateway-first proxy to shared /scheduler/master API
   - ✅ ADD: map gateway master response into legacy SchedulerAdminPage payload
   - ✅ ADD: default empty availability / shift_requirements arrays
   - ✅ ADD: fail-fast debug logs for upstream status / payload shape
   ====================================================================== */

import { NextResponse } from "next/server";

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

    worker_code?: string;
    employer?: string;
    permit_type?: string;
    payment_type?: string;
    remark?: string;
    worker_display_label?: string;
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

type GatewayLocation = {
  locationId?: string;
  locationName?: string;
  countryCode?: string;
  timeZone?: string;
  status?: string;
};

type GatewayWorker = {
  workerId?: string;
  name?: string;
  label?: string;
  employmentType?: string;
  status?: string;
  active?: boolean | string;
  eligible?: boolean | string;
  preferredLocation?: string;
};

type GatewayMasterData = {
  locations?: GatewayLocation[];
  workers?: GatewayWorker[];
  workerLocations?: unknown[];
  workerPositions?: unknown[];
};

type GatewayMasterResponse = {
  ok?: boolean;
  tenant?: string;
  data?: GatewayMasterData;
  reason?: string;
  message?: string;
  error?: string;
};

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

function getGatewayBase(): string {
  const base =
    process.env.AXTRACE_API_BASE ||
    process.env.NEXT_PUBLIC_AXTRACE_API_BASE ||
    "";

  return trimTrailingSlash(base);
}

function asString(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

function asBoolean(v: unknown): boolean {
  if (typeof v === "boolean") return v;
  if (typeof v === "string") {
    const s = v.trim().toLowerCase();
    return s === "true" || s === "1" || s === "yes" || s === "y" || s === "active";
  }
  return false;
}

async function parseJsonSafe(res: Response): Promise<unknown> {
  const text = await res.text();

  if (!text) return null;

  try {
    const parsed = JSON.parse(text);

    if (
      parsed &&
      typeof parsed === "object" &&
      "body" in parsed &&
      typeof (parsed as { body?: unknown }).body === "string"
    ) {
      try {
        return JSON.parse((parsed as { body: string }).body);
      } catch {
        return parsed;
      }
    }

    return parsed;
  } catch {
    return null;
  }
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object") return fallback;

  const obj = payload as Record<string, unknown>;

  if (typeof obj.reason === "string" && obj.reason.trim()) return obj.reason;
  if (typeof obj.message === "string" && obj.message.trim()) return obj.message;
  if (typeof obj.error === "string" && obj.error.trim()) return obj.error;

  return fallback;
}

function buildDefaultShiftRequirements(args: {
    restaurants: MasterRestaurant[];
    scheduleDate: string;
}): MasterShiftRequirement[] {
    const { restaurants, scheduleDate } = args;
    const weekDates = getWeekDatesFromAnchor(scheduleDate);

    const defaultShifts = [
        { shift: "10:00-14:00", required_workers: 1, required_skill: "" },
        { shift: "14:00-18:00", required_workers: 1, required_skill: "" },
        { shift: "18:00-22:00", required_workers: 1, required_skill: "" },
    ];

    const result: MasterShiftRequirement[] = [];

    for (const restaurant of restaurants) {
        const restaurantId = asString(restaurant.restaurant_id);
        if (!restaurantId) continue;

        for (const date of weekDates) {
            for (const shiftDef of defaultShifts) {
                result.push({
                    restaurant_id: restaurantId,
                    date,
                    shift: shiftDef.shift,
                    required_workers: shiftDef.required_workers,
                    required_skill: shiftDef.required_skill,
                });
            }
        }
    }

    return result;
}

function mergeShiftRequirements(
    rows: MasterShiftRequirement[]
): MasterShiftRequirement[] {
    const grouped = new Map<string, MasterShiftRequirement>();

    for (const row of rows) {
        const restaurantId = asString(row.restaurant_id);
        const date = asString(row.date);
        const shift = asString(row.shift);
        const requiredSkill = asString(row.required_skill);

        if (!restaurantId || !date || !shift) {
            continue;
        }

        const key = [restaurantId, date, shift, requiredSkill].join("||");
        const existing = grouped.get(key);

        if (!existing) {
            grouped.set(key, {
                restaurant_id: restaurantId,
                date,
                shift,
                required_workers: Number(row.required_workers || 0),
                required_skill: requiredSkill,
            });
            continue;
        }

        existing.required_workers += Number(row.required_workers || 0);
    }

    return Array.from(grouped.values()).sort((a, b) => {
        const dateCompare = a.date.localeCompare(b.date);
        if (dateCompare !== 0) return dateCompare;

        const restaurantCompare = a.restaurant_id.localeCompare(b.restaurant_id);
        if (restaurantCompare !== 0) return restaurantCompare;

        return a.shift.localeCompare(b.shift);
    });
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
    const pk = `TENANT#${tenantId.toUpperCase()}`;
    const tableName = getMasterTableByTenant(tenantId);
    const items: Record<string, unknown>[] = [];

    let lastEvaluatedKey: Record<string, unknown> | undefined = undefined;

    do {
        const resp = await ddb.send(
            new QueryCommand({
                TableName: tableName,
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

        if (entityType === "RESTAURANT" || entityType === "LOCATION") {
            restaurants.push({
                restaurant_id:
                    asString(item.restaurant_id) ||
                    asString(item.location_id) ||
                    asString(item.location_code) ||
                    asString(item.id),

                name:
                    asString(item.name) ||
                    asString(item.location_label) ||
                    asString(item.location_name_raw),

                location:
                    asString(item.location) ||
                    asString(item.zone) ||
                    asString(item.address) ||
                    asString(item.postal_district_label) ||
                    asString(item.country_code),

                priority:
                    asString(item.priority) ||
                    asString(item.record_status),

                active:
                    item.active === undefined ? true : asBoolean(item.active),
            });
            continue;
        }

        if (entityType === "WORKER") {
            const preferredLocations = asStringArray(item.preferred_locations);
            const singlePreferredLocation = asString(item.preferred_location);

            workers.push({
                worker_id:
                    asString(item.worker_id) ||
                    asString(item.user_id) ||
                    asString(item.id),
                name:
                    asString(item.worker_person_name) ||
                    asString(item.name) ||
                    asString(item.worker_name_cleaned) ||
                    asString(item.worker_name_raw),
                worker_type:
                    asString(item.worker_type) ||
                    asString(item.employment_type) ||
                    "part_time",
                skills: asStringArray(item.skills),
                preferred_locations:
                    preferredLocations.length > 0
                        ? preferredLocations
                        : singlePreferredLocation
                            ? [singlePreferredLocation]
                            : [],
                phone: asString(item.phone),
                active:
                    asBoolean(item.scheduler_eligible) ||
                    asBoolean(item.active),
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
    const tenantId = (url.searchParams.get("tenant_id") || "").trim().toLowerCase();
    const scheduleDate = (url.searchParams.get("schedule_date") || "").trim();

    if (!tenantId) {
      return NextResponse.json(
        {
          ok: false,
          reason: "tenant_id is required",
        } satisfies MasterApiResponse,
        { status: 400 }
      );
    }

    const gatewayBase = getGatewayBase();

    if (!gatewayBase) {
      return NextResponse.json(
        {
          ok: false,
          reason: "AXTRACE_API_BASE is not configured",
        } satisfies MasterApiResponse,
        { status: 500 }
      );
    }

    const upstreamParams = new URLSearchParams();
    upstreamParams.set("tenant", tenantId);

    if (scheduleDate) {
      upstreamParams.set("schedule_date", scheduleDate);
    }

    const upstreamUrl = `${gatewayBase}/scheduler/master?${upstreamParams.toString()}`;

    console.log("[scheduler/master proxy] tenantId =", tenantId);
    console.log("[scheduler/master proxy] upstreamUrl =", upstreamUrl);

    const res = await fetch(upstreamUrl, {
      method: "GET",
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
    });

    const data = (await parseJsonSafe(res)) as GatewayMasterResponse | null;

    console.log("[scheduler/master proxy] upstream status =", res.status);
    console.log(
      "[scheduler/master proxy] upstream data keys =",
      data && typeof data === "object" ? Object.keys(data) : "(non-object)"
    );

    if (!res.ok) {
      return NextResponse.json(
        {
          ok: false,
          reason: extractErrorMessage(data, "Failed to load scheduler master data."),
        } satisfies MasterApiResponse,
        { status: res.status }
      );
    }

    const payload = mapGatewayToLegacyPayload(data?.data);

    return NextResponse.json(
      {
        ok: true,
        tenant_id: tenantId,
        payload,
      } satisfies MasterApiResponse,
      { status: 200 }
    );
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