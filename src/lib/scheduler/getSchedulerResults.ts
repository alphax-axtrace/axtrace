/* ======================================================================
   src/lib/scheduler/getSchedulerResults.ts

   PURPOSE
   ----------------------------------------------------------------------
   Gateway-first Scheduler results loader for Next.js route handlers.

   This module centralizes:
   - tenant/date validation
   - host → gateway resolution
   - local demo/local mock fallback behavior
   - gateway /scheduler/list fetch
   - gateway /scheduler/master fetch
   - results normalization
   - requirement-aware summary building

   DESIGN
   ----------------------------------------------------------------------
   - no direct DynamoDB access
   - no AWS SDK usage
   - route stays thin
   - preserve existing Scheduler results response contract
   - additive dispatch/response field passthrough for UI sync

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-08
   - ADD: extract scheduler results proxy logic from route into lib
   - ALIGN: thin-route structure with Scheduler master API
   - KEEP: gateway-first behavior, demo mode, and local mock fallback
   - FIX: preserve dispatch_status / worker_response fields from upstream list
   - FIX: preserve slot_id / source_pk / source_sk for downstream UI workflows
   
   2026-04-11
    - FIX: normalize upstream open assignment rows into unassigned open-slot shape
    - FIX: clear worker binding fields from results rows when upstream status is open
    - ALIGN: ensure rejected/reopened assignments render in Open Shifts instead of worker rows
    - KEEP: dispatch audit field passthrough unchanged
   ====================================================================== */

import {
    buildSchedulerDemoResults,
    type SchedulerResultsRow,
} from "@/components/scheduler/demo/buildSchedulerDemoResults";

export type SchedulerResultsRowWithSkill = SchedulerResultsRow & {
    required_skill?: string;

    slot_id?: string;
    dispatch_status?: string;
    worker_response?: string;
    response_status?: string;
    whatsapp_status?: string;
    notify_sent_at?: string;
    dispatch_responded_at?: string;
    dispatch_accepted_at?: string;
    dispatch_rejected_at?: string;
    updated_at?: string;

    source_pk?: string;
    source_sk?: string;
};

type ScheduleSummaryWorker = {
    worker_id: string;
    worker_name: string;
    worker_phone: string;
    status: string;
};

type ScheduleSummaryRow = {
    tenant_id: string;
    restaurant_id: string;
    restaurant_name: string;
    date: string;
    shift: string;
    required_skill: string;
    required_workers: number;
    assigned_workers: number;
    open_slots: number;
    workers: ScheduleSummaryWorker[];
};

export type SchedulerResultsApiResponse = {
    ok: boolean;
    source?: string;
    tenant_id?: string;
    schedule_date?: string;
    start_date?: string;
    end_date?: string;
    schedule_rows?: SchedulerResultsRowWithSkill[];
    schedule_summary?: ScheduleSummaryRow[];
    reason?: string;
};

type GatewaySchedulerItem = {
    id?: string;
    slot_id?: string;

    workerId?: string;
    workerName?: string;
    workerPhone?: string;

    worker_id?: string;
    worker_name?: string;
    worker_phone?: string;
    worker_label?: string;

    location?: string;
    locationId?: string;
    locationName?: string;

    outlet_id?: string;
    outlet_name?: string;

    restaurant_id?: string;
    restaurant_name?: string;

    date?: string;
    shift?: string;
    start?: string;
    end?: string;
    status?: string;

    required_skill?: string;
    requiredSkill?: string;
    skill?: string;

    dispatch_status?: string;
    worker_response?: string;
    response_status?: string;
    whatsapp_status?: string;
    notify_sent_at?: string;
    dispatch_responded_at?: string;
    dispatch_accepted_at?: string;
    dispatch_rejected_at?: string;
    updated_at?: string;

    pk?: string;
    sk?: string;
    source_pk?: string;
    source_sk?: string;

    tenant?: string;
    tenant_id?: string;
    workspace?: string;
};

type GatewaySchedulerListResponse = {
    ok?: boolean;
    items?: GatewaySchedulerItem[];
    count?: number;
    workspace?: string;
    tenant?: string;
    tenant_id?: string;
    reason?: string;
    message?: string;
    error?: string;
};

type GatewayShiftRequirement = {
    restaurantId?: string;
    restaurant_id?: string;
    outletId?: string;
    outlet_id?: string;
    locationId?: string;
    location_id?: string;

    restaurantName?: string;
    restaurant_name?: string;
    outletName?: string;
    outlet_name?: string;
    locationName?: string;
    location_name?: string;

    date?: string;
    shift?: string;
    start?: string;
    end?: string;

    requiredWorkers?: number | string;
    required_workers?: number | string;

    requiredSkill?: string;
    required_skill?: string;
    skill?: string;
};

type NormalizedMasterShiftRequirement = {
    restaurant_id: string;
    restaurant_name: string;
    date: string;
    shift: string;
    required_workers: number;
    required_skill: string;
};

type GatewayMasterResponse = {
    ok?: boolean;
    tenant?: string;
    tenant_id?: string;
    week_label?: string;
    payload?: unknown;
    data?: unknown;
    reason?: string;
    message?: string;
    error?: string;
};

type JsonPrimitive = string | number | boolean | null;
type JsonValue = JsonPrimitive | JsonObject | JsonValue[];
type JsonObject = { [key: string]: JsonValue };

export async function getSchedulerResults(req: Request): Promise<{
    status: number;
    body: SchedulerResultsApiResponse;
}> {
    const url = new URL(req.url);

    const tenantId = asString(
        url.searchParams.get("tenant_id") || url.searchParams.get("tenant")
    ).toLowerCase();

    const scheduleDate = asString(url.searchParams.get("schedule_date"));
    const startDate = asString(url.searchParams.get("start_date"));
    const endDate = asString(url.searchParams.get("end_date"));

    const requestHost = getRequestHost(req);
    const devHost = getDevHostFromRequest(req);
    const effectiveHost = getEffectiveHost(req);

    if (!tenantId) {
        return {
            status: 400,
            body: {
                ok: false,
                reason: "tenant_id is required",
            },
        };
    }

    const resolvedRange = normalizeDateRange({
        scheduleDate,
        startDate,
        endDate,
    });

    if (!resolvedRange) {
        return {
            status: 400,
            body: {
                ok: false,
                reason:
                    "Either schedule_date or both start_date and end_date are required in YYYY-MM-DD format",
            },
        };
    }

    if (tenantId === "demo") {
        const demoRows = buildSchedulerDemoResults({
            tenantId,
            startDate: resolvedRange.startDate,
            endDate: resolvedRange.endDate,
        }) as SchedulerResultsRowWithSkill[];

        const demoSummary = buildRequirementAwareSummary({
            tenantId,
            rows: demoRows,
            requirements: [],
        });

        return {
            status: 200,
            body: {
                ok: true,
                source: "demo_results",
                tenant_id: tenantId,
                schedule_date: resolvedRange.scheduleDate,
                start_date: resolvedRange.startDate,
                end_date: resolvedRange.endDate,
                schedule_rows: demoRows,
                schedule_summary: demoSummary,
            },
        };
    }

    if (shouldUseLocalMockResults(req)) {
        console.log("[scheduler/results proxy] using local mock results");
        console.log("[scheduler/results proxy] effective host =", effectiveHost);
        console.log("[scheduler/results proxy] tenantId =", tenantId);

        const demoRows = buildSchedulerDemoResults({
            tenantId,
            startDate: resolvedRange.startDate,
            endDate: resolvedRange.endDate,
        }) as SchedulerResultsRowWithSkill[];

        const demoSummary = buildRequirementAwareSummary({
            tenantId,
            rows: demoRows,
            requirements: [],
        });

        return {
            status: 200,
            body: {
                ok: true,
                source: "local_mock_results",
                tenant_id: tenantId,
                schedule_date: resolvedRange.scheduleDate,
                start_date: resolvedRange.startDate,
                end_date: resolvedRange.endDate,
                schedule_rows: demoRows,
                schedule_summary: demoSummary,
            },
        };
    }

    const gatewayBase =
        process.env.AXTRACE_API_BASE ||
        process.env.AUTH_GATEWAY_BASE_URL ||
        process.env.NEXT_PUBLIC_AXTRACE_API_BASE ||
        process.env.NEXT_PUBLIC_AUTH_GATEWAY_BASE_URL;

    if (!gatewayBase) {
        return {
            status: 500,
            body: {
                ok: false,
                reason: "Missing AXTRACE API base configuration",
            },
        };
    }

    const upstream = await fetchGatewayResults(
        gatewayBase,
        tenantId,
        resolvedRange.startDate,
        resolvedRange.endDate
    );

    console.log(
        "[scheduler/results proxy] final upstream url =",
        upstream.upstreamUrl
    );
    console.log(
        "[scheduler/results proxy] final upstream status =",
        upstream.status
    );
    console.log(
        "[scheduler/results proxy] final upstream keys =",
        upstream.data && typeof upstream.data === "object"
            ? Object.keys(upstream.data)
            : "(non-object)"
    );

    if (!upstream.ok) {
        return {
            status: upstream.status || 500,
            body: {
                ok: false,
                reason: extractErrorMessage(
                    upstream.data,
                    "Failed to load scheduler results."
                ),
            },
        };
    }

    const items = Array.isArray(upstream.data?.items) ? upstream.data.items : [];

    const normalizedRows: SchedulerResultsRowWithSkill[] = [];
    const seen = new Set<string>();

    for (const item of items) {
        const row = normalizeScheduleRow(item, tenantId);

        if (
            !isDateWithinInclusiveRange(
                row.date,
                resolvedRange.startDate,
                resolvedRange.endDate
            )
        ) {
            continue;
        }

        const dedupeKey = [
            row.tenant_id,
            row.restaurant_id,
            row.date,
            row.shift,
            row.required_skill || "",
            row.worker_id || "open",
            row.status,
            row.slot_id || "",
        ].join("::");

        if (seen.has(dedupeKey)) {
            continue;
        }

        seen.add(dedupeKey);
        normalizedRows.push(row);
    }

    normalizedRows.sort((a, b) => {
        const dateCompare = a.date.localeCompare(b.date);
        if (dateCompare !== 0) return dateCompare;

        const restaurantCompare = a.restaurant_name.localeCompare(
            b.restaurant_name
        );
        if (restaurantCompare !== 0) return restaurantCompare;

        const shiftCompare = a.shift.localeCompare(b.shift);
        if (shiftCompare !== 0) return shiftCompare;

        const skillCompare = (a.required_skill || "").localeCompare(
            b.required_skill || ""
        );
        if (skillCompare !== 0) return skillCompare;

        return a.worker_name.localeCompare(b.worker_name);
    });

    const master = await fetchGatewayMaster(
        gatewayBase,
        tenantId,
        resolvedRange.scheduleDate
    );

    console.log(
        "[scheduler/results proxy] master upstream url =",
        master.upstreamUrl
    );
    console.log(
        "[scheduler/results proxy] master upstream status =",
        master.status
    );
    console.log(
        "[scheduler/results proxy] master requirement_count =",
        master.requirements.length
    );

    const filteredRequirements = master.requirements.filter((req) =>
        isDateWithinInclusiveRange(
            req.date,
            resolvedRange.startDate,
            resolvedRange.endDate
        )
    );

    const scheduleSummary = buildRequirementAwareSummary({
        tenantId,
        rows: normalizedRows,
        requirements: filteredRequirements,
    });

    return {
        status: 200,
        body: {
            ok: true,
            source: "gateway_results",
            tenant_id: tenantId,
            schedule_date: resolvedRange.scheduleDate,
            start_date: resolvedRange.startDate,
            end_date: resolvedRange.endDate,
            schedule_rows: normalizedRows,
            schedule_summary: scheduleSummary,
        },
    };
}

function asString(value: unknown): string {
    return typeof value === "string" ? value.trim() : "";
}

function asNumber(value: unknown, fallback = 0): number {
    if (typeof value === "number" && Number.isFinite(value)) {
        return value;
    }

    if (typeof value === "string") {
        const trimmed = value.trim();
        if (!trimmed) return fallback;

        const parsed = Number(trimmed);
        return Number.isFinite(parsed) ? parsed : fallback;
    }

    return fallback;
}

function isIsoDateString(value: string): boolean {
    return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function normalizeHost(host: string): string {
    return host.trim().toLowerCase();
}

function getRequestHost(req: Request): string {
    const forwardedHost = asString(req.headers.get("x-forwarded-host"));
    const host = asString(req.headers.get("host"));
    return normalizeHost(forwardedHost || host);
}

function isLocalHost(host: string): boolean {
    const normalized = normalizeHost(host);
    return normalized === "localhost:3000" || normalized === "127.0.0.1:3000";
}

function isTenantStagingHost(host: string): boolean {
    return /^staging-[a-z0-9-]+\.axtrace\.ai$/.test(normalizeHost(host));
}

function getDevHostFromRequest(req: Request): string {
    const requestUrl = new URL(req.url);
    const directDevHost = normalizeHost(
        asString(requestUrl.searchParams.get("dev_host"))
    );

    if (directDevHost) {
        return directDevHost;
    }

    const referer = asString(req.headers.get("referer"));
    if (!referer) {
        return "";
    }

    try {
        const refererUrl = new URL(referer);
        return normalizeHost(asString(refererUrl.searchParams.get("dev_host")));
    } catch {
        return "";
    }
}

function getEffectiveHost(req: Request): string {
    const requestHost = getRequestHost(req);
    const devHost = getDevHostFromRequest(req);

    if (isLocalHost(requestHost) && devHost) {
        return devHost;
    }

    return requestHost;
}

function isDemoHost(host: string): boolean {
    const normalized = normalizeHost(host);

    return (
        normalized === "staging-demo.axtrace.ai" ||
        normalized === "demo.axtrace.ai"
    );
}

function shouldUseLocalMockResults(req: Request): boolean {
    const requestHost = getRequestHost(req);
    const devHost = getDevHostFromRequest(req);
    const effectiveHost = getEffectiveHost(req);

    if (isDemoHost(effectiveHost)) {
        return true;
    }

    if (isLocalHost(requestHost) && devHost && isDemoHost(devHost)) {
        return true;
    }

    if (isLocalHost(requestHost) && !devHost) {
        return true;
    }

    if (isTenantStagingHost(effectiveHost)) {
        return false;
    }

    return false;
}

function resolveGatewayBaseFromHost(req: Request): string {
    const requestHost = getRequestHost(req);
    const devHost = getDevHostFromRequest(req);

    const effectiveHost =
        isLocalHost(requestHost) && devHost ? devHost : requestHost;

    const host = normalizeHost(effectiveHost);

    switch (host) {
        case "staging-app.axtrace.ai":
            return "https://staging-api.axtrace.ai";

        case "app.axtrace.ai":
            return "https://api.axtrace.ai";

        case "staging-demo.axtrace.ai":
            return "https://staging-api.axtrace.ai";

        case "demo.axtrace.ai":
            return "https://api.axtrace.ai";

        default:
            throw new Error(
                `[scheduler/results] Unsupported host → API mapping: ${host}`
            );
    }
}

function normalizeDateRange(args: {
    scheduleDate?: string;
    startDate?: string;
    endDate?: string;
}): { startDate: string; endDate: string; scheduleDate: string } | null {
    const scheduleDate = (args.scheduleDate || "").trim();
    const rawStart = (args.startDate || "").trim();
    const rawEnd = (args.endDate || "").trim();

    if (scheduleDate) {
        if (!isIsoDateString(scheduleDate)) return null;

        return {
            startDate: scheduleDate,
            endDate: scheduleDate,
            scheduleDate,
        };
    }

    if (!rawStart || !rawEnd) {
        return null;
    }

    if (!isIsoDateString(rawStart) || !isIsoDateString(rawEnd)) {
        return null;
    }

    const startDate = rawStart <= rawEnd ? rawStart : rawEnd;
    const endDate = rawStart <= rawEnd ? rawEnd : rawStart;

    return {
        startDate,
        endDate,
        scheduleDate: startDate,
    };
}

function isJsonObject(value: unknown): value is JsonObject {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseJsonString(text: string): unknown {
    try {
        return JSON.parse(text) as unknown;
    } catch {
        return null;
    }
}

async function parseJsonSafe(res: Response): Promise<unknown> {
    const text = await res.text();

    if (!text) return null;

    const parsed = parseJsonString(text);

    if (!isJsonObject(parsed)) {
        return parsed;
    }

    const bodyValue = parsed.body;

    if (typeof bodyValue === "string") {
        const parsedBody = parseJsonString(bodyValue);
        return parsedBody ?? parsed;
    }

    return parsed;
}

function extractErrorMessage(payload: unknown, fallback: string): string {
    if (!payload || typeof payload !== "object") return fallback;

    const obj = payload as Record<string, unknown>;

    if (typeof obj.reason === "string" && obj.reason.trim()) return obj.reason;
    if (typeof obj.message === "string" && obj.message.trim()) return obj.message;
    if (typeof obj.error === "string" && obj.error.trim()) return obj.error;

    return fallback;
}

function isDateWithinInclusiveRange(
    value: string,
    startDate: string,
    endDate: string
): boolean {
    if (!value) return false;
    return value >= startDate && value <= endDate;
}

function normalizeScheduleRow(
    item: GatewaySchedulerItem,
    fallbackTenantId: string
): SchedulerResultsRowWithSkill {
    const restaurantId =
        asString(item.restaurant_id) ||
        asString(item.outlet_id) ||
        asString(item.locationId) ||
        asString(item.location);

    const restaurantName =
        asString(item.restaurant_name) ||
        asString(item.outlet_name) ||
        asString(item.locationName) ||
        asString(item.location);

    const rawWorkerId = asString(item.worker_id) || asString(item.workerId);

    const rawWorkerName =
        asString(item.worker_name) ||
        asString(item.workerName) ||
        asString(item.worker_label);

    const rawWorkerPhone =
        asString(item.worker_phone) || asString(item.workerPhone);

    const requiredSkill =
        asString(item.required_skill) ||
        asString(item.requiredSkill) ||
        asString(item.skill);

    const rawStatus = asString(item.status).toLowerCase();
    const isOpenLikeStatus =
        rawStatus === "open" || rawStatus === "unassigned";

    const workerId = isOpenLikeStatus ? "" : rawWorkerId;
    const workerName = isOpenLikeStatus ? "" : rawWorkerName;
    const workerPhone = isOpenLikeStatus ? "" : rawWorkerPhone;

    const normalizedStatus = isOpenLikeStatus
        ? "unassigned"
        : workerId
            ? rawStatus || "assigned"
            : "unassigned";

    return {
        tenant_id:
            asString(item.tenant_id) || asString(item.tenant) || fallbackTenantId,
        restaurant_id: restaurantId,
        restaurant_name: restaurantName,
        date: asString(item.date),
        shift: asString(item.shift),
        required_skill: requiredSkill || "",
        worker_id: workerId,
        worker_name: workerName,
        worker_phone: workerPhone,
        status: normalizedStatus,

        slot_id: asString(item.slot_id) || asString(item.id),

        dispatch_status: asString(item.dispatch_status),
        worker_response: asString(item.worker_response),
        response_status: asString(item.response_status),
        whatsapp_status: asString(item.whatsapp_status),
        notify_sent_at: asString(item.notify_sent_at),
        dispatch_responded_at: asString(item.dispatch_responded_at),
        dispatch_accepted_at: asString(item.dispatch_accepted_at),
        dispatch_rejected_at: asString(item.dispatch_rejected_at),
        updated_at: asString(item.updated_at),

        source_pk: asString(item.source_pk) || asString(item.pk),
        source_sk: asString(item.source_sk) || asString(item.sk),
    };
}

function normalizeMasterShiftRequirements(
    payload: unknown
): NormalizedMasterShiftRequirement[] {
    if (!payload || typeof payload !== "object") {
        return [];
    }

    const obj = payload as Record<string, unknown>;
    const restaurantsRaw = Array.isArray(obj.restaurants) ? obj.restaurants : [];
    const requirementsRaw = Array.isArray(obj.shift_requirements)
        ? obj.shift_requirements
        : [];

    const restaurantNameMap = new Map<string, string>();

    for (const restaurant of restaurantsRaw) {
        if (!restaurant || typeof restaurant !== "object") continue;

        const r = restaurant as Record<string, unknown>;
        const id = asString(r.restaurant_id);
        const name = asString(r.name);

        if (id) {
            restaurantNameMap.set(id, name || id);
        }
    }

    const normalized: NormalizedMasterShiftRequirement[] = [];

    for (const item of requirementsRaw) {
        if (!item || typeof item !== "object") continue;

        const req = item as GatewayShiftRequirement;

        const restaurantId =
            asString(req.restaurant_id) ||
            asString(req.restaurantId) ||
            asString(req.outlet_id) ||
            asString(req.outletId) ||
            asString(req.location_id) ||
            asString(req.locationId);

        const date = asString(req.date);

        const shift =
            asString(req.shift) ||
            (() => {
                const start = asString(req.start);
                const end = asString(req.end);
                return start && end ? `${start}-${end}` : "";
            })();

        const requiredWorkers = asNumber(
            req.required_workers ?? req.requiredWorkers,
            0
        );

        const requiredSkill =
            asString(req.required_skill) ||
            asString(req.requiredSkill) ||
            asString(req.skill);

        const restaurantName =
            asString(req.restaurant_name) ||
            asString(req.restaurantName) ||
            asString(req.outlet_name) ||
            asString(req.outletName) ||
            asString(req.location_name) ||
            asString(req.locationName) ||
            restaurantNameMap.get(restaurantId) ||
            restaurantId;

        if (!restaurantId || !date || !shift || requiredWorkers <= 0) {
            continue;
        }

        normalized.push({
            restaurant_id: restaurantId,
            restaurant_name: restaurantName,
            date,
            shift,
            required_workers: requiredWorkers,
            required_skill: requiredSkill || "",
        });
    }

    const mergedMap = new Map<string, NormalizedMasterShiftRequirement>();

    for (const req of normalized) {
        const key = [
            req.restaurant_id,
            req.date,
            req.shift,
            req.required_skill || "",
        ].join("::");

        const existing = mergedMap.get(key);

        if (!existing) {
            mergedMap.set(key, { ...req });
            continue;
        }

        existing.required_workers += req.required_workers;
    }

    return Array.from(mergedMap.values()).sort((a, b) => {
        const dateCompare = a.date.localeCompare(b.date);
        if (dateCompare !== 0) return dateCompare;

        const restaurantCompare = a.restaurant_name.localeCompare(b.restaurant_name);
        if (restaurantCompare !== 0) return restaurantCompare;

        const shiftCompare = a.shift.localeCompare(b.shift);
        if (shiftCompare !== 0) return shiftCompare;

        return (a.required_skill || "").localeCompare(b.required_skill || "");
    });
}

async function fetchGatewayResults(
    gatewayBase: string,
    tenantId: string,
    startDate: string,
    endDate: string
): Promise<{
    ok: boolean;
    status: number;
    data: GatewaySchedulerListResponse | null;
    upstreamUrl: string;
}> {
    const attempts: Array<{
        path: string;
        params: URLSearchParams;
    }> = [];

    const paramsPrimary = new URLSearchParams();
    paramsPrimary.set("tenant_id", tenantId);
    paramsPrimary.set("start_date", startDate);
    paramsPrimary.set("end_date", endDate);

    attempts.push({
        path: "/scheduler/list",
        params: paramsPrimary,
    });

    const paramsFallback1 = new URLSearchParams();
    paramsFallback1.set("tenant", tenantId);
    paramsFallback1.set("start_date", startDate);
    paramsFallback1.set("end_date", endDate);

    attempts.push({
        path: "/scheduler/list",
        params: paramsFallback1,
    });

    const paramsFallback2 = new URLSearchParams();
    paramsFallback2.set("tenant_id", tenantId);
    paramsFallback2.set("start_date", startDate);
    paramsFallback2.set("end_date", endDate);

    attempts.push({
        path: "/list",
        params: paramsFallback2,
    });

    const paramsFallback3 = new URLSearchParams();
    paramsFallback3.set("tenant", tenantId);
    paramsFallback3.set("start_date", startDate);
    paramsFallback3.set("end_date", endDate);

    attempts.push({
        path: "/list",
        params: paramsFallback3,
    });

    let lastStatus = 500;
    let lastData: GatewaySchedulerListResponse | null = null;
    let lastUrl = "";

    for (const attempt of attempts) {
        const upstreamUrl = `${gatewayBase}${attempt.path}?${attempt.params.toString()}`;

        console.log("[scheduler/results proxy] trying upstream =", upstreamUrl);

        const res = await fetch(upstreamUrl, {
            method: "GET",
            cache: "no-store",
            headers: {
                Accept: "application/json",
            },
        });

        const data =
            (await parseJsonSafe(res)) as GatewaySchedulerListResponse | null;

        console.log("[scheduler/results proxy] upstream status =", res.status);
        console.log(
            "[scheduler/results proxy] upstream data keys =",
            data && typeof data === "object" ? Object.keys(data) : "(non-object)"
        );

        lastStatus = res.status;
        lastData = data;
        lastUrl = upstreamUrl;

        if (res.ok) {
            return {
                ok: true,
                status: res.status,
                data,
                upstreamUrl,
            };
        }

        if (res.status !== 404) {
            return {
                ok: false,
                status: res.status,
                data,
                upstreamUrl,
            };
        }
    }

    return {
        ok: false,
        status: lastStatus,
        data: lastData,
        upstreamUrl: lastUrl,
    };
}

async function fetchGatewayMaster(
    gatewayBase: string,
    tenantId: string,
    scheduleDate: string
): Promise<{
    ok: boolean;
    status: number;
    requirements: NormalizedMasterShiftRequirement[];
    upstreamUrl: string;
    raw: GatewayMasterResponse | null;
}> {
    const attempts: Array<{
        path: string;
        params: URLSearchParams;
    }> = [];

    const paramsPrimary = new URLSearchParams();
    paramsPrimary.set("tenant_id", tenantId);
    paramsPrimary.set("schedule_date", scheduleDate);

    attempts.push({
        path: "/scheduler/master",
        params: paramsPrimary,
    });

    const paramsFallback1 = new URLSearchParams();
    paramsFallback1.set("tenant", tenantId);
    paramsFallback1.set("schedule_date", scheduleDate);

    attempts.push({
        path: "/scheduler/master",
        params: paramsFallback1,
    });

    const paramsFallback2 = new URLSearchParams();
    paramsFallback2.set("tenant_id", tenantId);
    paramsFallback2.set("schedule_date", scheduleDate);

    attempts.push({
        path: "/master",
        params: paramsFallback2,
    });

    const paramsFallback3 = new URLSearchParams();
    paramsFallback3.set("tenant", tenantId);
    paramsFallback3.set("schedule_date", scheduleDate);

    attempts.push({
        path: "/master",
        params: paramsFallback3,
    });

    let lastStatus = 500;
    let lastUrl = "";
    let lastRaw: GatewayMasterResponse | null = null;

    for (const attempt of attempts) {
        const upstreamUrl = `${gatewayBase}${attempt.path}?${attempt.params.toString()}`;

        console.log("[scheduler/results proxy] trying master upstream =", upstreamUrl);

        const res = await fetch(upstreamUrl, {
            method: "GET",
            cache: "no-store",
            headers: {
                Accept: "application/json",
            },
        });

        const raw = (await parseJsonSafe(res)) as GatewayMasterResponse | null;

        console.log("[scheduler/results proxy] master upstream status =", res.status);
        console.log(
            "[scheduler/results proxy] master upstream keys =",
            raw && typeof raw === "object" ? Object.keys(raw) : "(non-object)"
        );

        lastStatus = res.status;
        lastUrl = upstreamUrl;
        lastRaw = raw;

        if (res.ok) {
            const sourcePayload =
                (raw && typeof raw === "object" && raw.payload) ||
                (raw && typeof raw === "object" && raw.data) ||
                null;

            return {
                ok: true,
                status: res.status,
                requirements: normalizeMasterShiftRequirements(sourcePayload),
                upstreamUrl,
                raw,
            };
        }

        if (res.status !== 404) {
            break;
        }
    }

    return {
        ok: false,
        status: lastStatus,
        requirements: [],
        upstreamUrl: lastUrl,
        raw: lastRaw,
    };
}

function buildRequirementAwareSummary(args: {
    tenantId: string;
    rows: SchedulerResultsRowWithSkill[];
    requirements: NormalizedMasterShiftRequirement[];
}): ScheduleSummaryRow[] {
    const summaryMap = new Map<string, ScheduleSummaryRow>();

    for (const req of args.requirements) {
        const key = [
            args.tenantId,
            req.restaurant_id,
            req.date,
            req.shift,
            req.required_skill || "",
        ].join("::");

        if (!summaryMap.has(key)) {
            summaryMap.set(key, {
                tenant_id: args.tenantId,
                restaurant_id: req.restaurant_id,
                restaurant_name: req.restaurant_name,
                date: req.date,
                shift: req.shift,
                required_skill: req.required_skill || "",
                required_workers: req.required_workers,
                assigned_workers: 0,
                open_slots: 0,
                workers: [],
            });
        } else {
            summaryMap.get(key)!.required_workers += req.required_workers;
        }
    }

    for (const row of args.rows) {
        const key = [
            row.tenant_id,
            row.restaurant_id,
            row.date,
            row.shift,
            row.required_skill || "",
        ].join("::");

        if (!summaryMap.has(key)) {
            summaryMap.set(key, {
                tenant_id: row.tenant_id,
                restaurant_id: row.restaurant_id,
                restaurant_name: row.restaurant_name,
                date: row.date,
                shift: row.shift,
                required_skill: row.required_skill || "",
                required_workers: 0,
                assigned_workers: 0,
                open_slots: 0,
                workers: [],
            });
        }

        const entry = summaryMap.get(key)!;

        if (row.worker_id) {
            entry.assigned_workers += 1;
        }

        entry.workers.push({
            worker_id: row.worker_id,
            worker_name: row.worker_name,
            worker_phone: row.worker_phone,
            status: row.status,
        });
    }

    for (const entry of summaryMap.values()) {
        entry.open_slots = Math.max(
            entry.required_workers - entry.assigned_workers,
            0
        );
    }

    return Array.from(summaryMap.values()).sort((a, b) => {
        const dateCompare = a.date.localeCompare(b.date);
        if (dateCompare !== 0) return dateCompare;

        const restaurantCompare = a.restaurant_name.localeCompare(
            b.restaurant_name
        );
        if (restaurantCompare !== 0) return restaurantCompare;

        const shiftCompare = a.shift.localeCompare(b.shift);
        if (shiftCompare !== 0) return shiftCompare;

        const skillCompare = (a.required_skill || "").localeCompare(
            b.required_skill || ""
        );
        if (skillCompare !== 0) return skillCompare;

        return a.restaurant_id.localeCompare(b.restaurant_id);
    });
}