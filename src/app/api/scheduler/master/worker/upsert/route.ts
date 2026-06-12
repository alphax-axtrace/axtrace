/* ======================================================================
   src/app/api/scheduler/master/worker/upsert/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Worker Master Data UPSERT endpoint for Scheduler Admin.

   This route is proxy-only.
   It does not write DynamoDB directly from the Next.js app layer.

   It preserves the legacy UI request contract:

   {
     tenant_id: string,
     worker: {
       worker_id: string,
       worker_code?: string,
       name: string,
       worker_type: string,
       phone?: string,
       employer?: string,
       permit_type?: string,
       payment_type?: string,
       preferred_location?: string,
       preferred_locations?: string[],
       remark?: string,
       school?: string,
       worker_display_label?: string,
       active?: boolean,
       skills?: string[]
     }
   }

   And maps it to the scheduler gateway UPSERT contract:

   POST {AXTRACE_API_BASE}/scheduler/workers

   {
     tenant: string,
     workerId: string,
     workerCode?: string,
     name: string,
     employmentType?: string,
     phone?: string,
     employer?: string,
     permitType?: string,
     paymentType?: string,
     preferredLocation?: string,
     preferredLocations?: string[],
     remark?: string,
     school?: string,
     label?: string,
     active?: boolean,
     skills?: string[]
   }

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-18
   - ✅ ADD: /api/scheduler/master/worker/upsert endpoint
   - ✅ ADD: tenant-scoped worker upsert support for Scheduler Admin
   - ✅ ADD: support extended worker attributes
   - ✅ ADD: worker_display_label support for UI rendering
   - ✅ KEEP: backward compatibility with existing scheduler worker_id usage

   2026-03-19
   - ✅ REFACTOR: remove direct DynamoDB write from Next.js route
   - ✅ REFACTOR: convert route to gateway-first proxy
   - ✅ FIX: standardize worker save path to POST /scheduler/workers
   - ✅ FIX: support preferred_location + preferred_locations normalization
   - ✅ FIX: return upstream item payload so Scheduler Admin UI can re-render saved row correctly
   - ✅ ADD: richer proxy logging for payload diagnostics

   2026-03-19
   - ✅ FIX: resolve bad merge variable mismatch (`worker` vs `body.worker` / `workerId`)
   - ✅ FIX: remove broken references causing TS2552 compile errors
   - ✅ FIX: validate legacy request body safely before proxying
   - ✅ KEEP: demo tenant short-circuit for local admin testing

   2026-03-19
   - ✅ FIX: clean proxy response handling for copy-paste-safe build
   - ✅ KEEP: gateway path aligned to /scheduler/workers
   ====================================================================== */

import { NextResponse } from "next/server";
import type {
  AssignmentDay,
  FixedAssignmentSlot,
} from "@/components/scheduler/master-data/workerFixedAssignmentTypes";
type LegacyWorker = {
  worker_id: string;
  worker_code?: string;
  name: string;
  worker_type: string;
  phone?: string;
  employer?: string;
  permit_type?: string;
  payment_type?: string;
  address?: string;
  referral?: string;
  pay_type?: string;
  hourly_rate?: number;
  daily_rate?: number;
  monthly_salary?: number;
  annual_leave_entitlement_days?: number;
  medical_leave_entitlement_days?: number;
  salary_effective_date?: string;
  preferred_location?: string;
  preferred_locations?: string[];
  remark?: string;
  school?: string;
  worker_display_label?: string;
  gender?: string;
  preferred_language?: string;
  join_date?: string;
  end_date?: string;
  active?: boolean;
  skills?: string[];
  assignment_mode?: "FIXED" | "FLOATER";
  working_package?: "4_DAY" | "5_DAY" | "6_DAY";
  fixed_assignment_slots?: FixedAssignmentSlot[];
  fixedAssignmentSlots?: FixedAssignmentSlot[];
};

type LegacyUpsertWorkerRequest = {
  tenant_id: string;
  worker: LegacyWorker;
};

type GatewayUpsertWorkerRequest = {
  tenant: string;
  workerId: string;
  workerCode?: string;
  name: string;
  employmentType?: string;
  assignmentMode?: "FIXED" | "FLOATER";
  workingPackage?: "4_DAY" | "5_DAY" | "6_DAY";
  phone?: string;
  employer?: string;
  permitType?: string;
  paymentType?: string;
  payType?: string;
  address?: string;
  referral?: string;
  hourlyRate?: number;
  dailyRate?: number;
  monthlySalary?: number;
  annualLeaveEntitlementDays?: number;
  medicalLeaveEntitlementDays?: number;
  salaryEffectiveDate?: string;
  preferredLocation?: string;
  preferredLocations?: string[];
  remark?: string;
  school?: string;
  label?: string;
  gender?: string;
  preferredLanguage?: string;
  joinDate?: string;
  endDate?: string;
  active?: boolean;
  skills?: string[];
  fixedAssignmentSlots?: FixedAssignmentSlot[];
  fixed_assignment_slots?: FixedAssignmentSlot[];
};

type UnknownRecord = Record<string, unknown>;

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

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function asOptionalString(value: unknown): string | undefined {
  const text = asString(value);
  return text || undefined;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => asString(item)).filter(Boolean);
}

function normalizeFixedAssignmentSlots(
  value: unknown
): FixedAssignmentSlot[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => {
      if (!item || typeof item !== "object") {
        return null;
      }

      const slot = item as Record<string, unknown>;

      const locationId =
        asOptionalString(slot.location_id) ??
        asOptionalString(slot.locationId);

      const startTime =
        asOptionalString(slot.start_time) ??
        asOptionalString(slot.startTime);

      const endTime =
        asOptionalString(slot.end_time) ??
        asOptionalString(slot.endTime);

      if (!locationId || !startTime || !endTime) {
        return null;
      }

      return {
        locationId,
        locationLabel:
          asOptionalString(slot.location_label) ??
          asOptionalString(slot.locationLabel),

        assignmentSource:
          asOptionalString(slot.assignment_source) ??
          asOptionalString(slot.assignmentSource),

        requirementId:
          asOptionalString(slot.requirement_id) ??
          asOptionalString(slot.requirementId),

        startTime,
        endTime,

        days: Array.isArray(slot.days)
          ? slot.days.filter(
            (day): day is AssignmentDay =>
              typeof day === "string"
          ) as AssignmentDay[]
          : [],

        skill: asOptionalString(slot.skill),
      };
    })
    .filter(Boolean) as FixedAssignmentSlot[];
}

function normalizePreferredLocations(
  preferredLocation: unknown,
  preferredLocations: unknown
): { preferredLocation?: string; preferredLocations?: string[] } {
  const single = asString(preferredLocation);
  const list = asStringArray(preferredLocations);

  const merged = [...list];

  if (single && !merged.includes(single)) {
    merged.unshift(single);
  }

  return {
    preferredLocation: single || undefined,
    preferredLocations: merged.length > 0 ? merged : undefined,
  };
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object") return fallback;

  const obj = payload as UnknownRecord;

  if (typeof obj.reason === "string" && obj.reason.trim()) return obj.reason;
  if (typeof obj.message === "string" && obj.message.trim()) return obj.message;
  if (typeof obj.error === "string" && obj.error.trim()) return obj.error;

  return fallback;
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

function mapLegacyToGatewayBody(
  input: LegacyUpsertWorkerRequest
): GatewayUpsertWorkerRequest {
  const tenant = asString(input.tenant_id);
  const worker = input.worker ?? {
    worker_id: "",
    name: "",
    worker_type: "",
  };

  const normalizedPreferred = normalizePreferredLocations(
    worker.preferred_location,
    worker.preferred_locations
  );
  const fixedAssignmentSlots = normalizeFixedAssignmentSlots(
    worker.fixed_assignment_slots ?? worker.fixedAssignmentSlots
  );

  return {
    tenant,
    workerId: asString(worker.worker_id),
    workerCode: asOptionalString(worker.worker_code),
    name: asString(worker.name),
    employmentType: asOptionalString(worker.worker_type),
    assignmentMode: worker.assignment_mode,
    workingPackage: worker.working_package,
    phone: asOptionalString(worker.phone),
    employer: asOptionalString(worker.employer),
    permitType: asOptionalString(worker.permit_type),
    paymentType: asOptionalString(worker.payment_type),
    address: asOptionalString(worker.address),
    referral: asOptionalString(worker.referral),
    payType: asOptionalString(worker.pay_type),
    hourlyRate: worker.hourly_rate,
    dailyRate: worker.daily_rate,
    monthlySalary: worker.monthly_salary,
    annualLeaveEntitlementDays: worker.annual_leave_entitlement_days,
    medicalLeaveEntitlementDays: worker.medical_leave_entitlement_days,
    salaryEffectiveDate: asOptionalString(worker.salary_effective_date),
    preferredLocation: normalizedPreferred.preferredLocation,
    preferredLocations: normalizedPreferred.preferredLocations,
    remark: asOptionalString(worker.remark),
    school: asOptionalString(worker.school),
    label: asOptionalString(worker.worker_display_label),
    gender: asOptionalString(worker.gender),
    preferredLanguage: asOptionalString(worker.preferred_language),
    joinDate: asOptionalString(worker.join_date),
    endDate: asOptionalString(worker.end_date),
    active: typeof worker.active === "boolean" ? worker.active : undefined,
    skills: asStringArray(worker.skills),
    fixedAssignmentSlots:
      fixedAssignmentSlots.length > 0 ? fixedAssignmentSlots : undefined,
    fixed_assignment_slots:
      fixedAssignmentSlots.length > 0 ? fixedAssignmentSlots : undefined,
  };
}

function extractUpstreamItem(payload: unknown): UnknownRecord | null {
  if (!payload || typeof payload !== "object") return null;

  const obj = payload as UnknownRecord;
  const item = obj.item;

  if (item && typeof item === "object") {
    return item as UnknownRecord;
  }

  return null;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as LegacyUpsertWorkerRequest;

    const tenantId = asString(body?.tenant_id).toLowerCase();
    const worker = body?.worker;
    const workerId = asString(worker?.worker_id);
    const workerName = asString(worker?.name);

    if (!tenantId) {
      return NextResponse.json(
        { ok: false, reason: "tenant_id is required" },
        { status: 400 }
      );
    }

    if (!workerId) {
      return NextResponse.json(
        { ok: false, reason: "worker.worker_id is required" },
        { status: 400 }
      );
    }

    if (!workerName) {
      return NextResponse.json(
        { ok: false, reason: "worker.name is required" },
        { status: 400 }
      );
    }

    if (tenantId === "demo") {
      return NextResponse.json(
        {
          ok: true,
          tenant_id: tenantId,
          worker_id: workerId,
          item: {
            worker_id: workerId,
            name: workerName,
            ...(worker ? worker : {}),
          },
          mocked: true,
        },
        { status: 200 }
      );
    }

    const gatewayBase = getGatewayBase();

    if (!gatewayBase) {
      return NextResponse.json(
        { ok: false, reason: "AXTRACE_API_BASE is not configured" },
        { status: 500 }
      );
    }

    const upstreamUrl = `${gatewayBase}/scheduler/workers`;
    const upstreamBody = mapLegacyToGatewayBody(body);

    console.log("[scheduler worker upsert proxy] upstreamUrl =", upstreamUrl);
    console.log(
      "[scheduler worker upsert proxy] tenantId =",
      tenantId,
      "workerId =",
      workerId
    );

    const upstream = await fetch(upstreamUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      cache: "no-store",
      body: JSON.stringify(upstreamBody),
    });

    const payload = await parseJsonSafe(upstream);

    if (!upstream.ok) {
      return NextResponse.json(
        {
          ok: false,
          reason: extractErrorMessage(payload, "Failed to upsert worker."),
          upstream_payload: payload,
        },
        { status: upstream.status }
      );
    }

    const upstreamItem = extractUpstreamItem(payload);

    return NextResponse.json(
      {
        ok: true,
        tenant_id: tenantId,
        worker_id: workerId,
        item: upstreamItem,
        upstream_payload: payload,
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to upsert worker.";

    return NextResponse.json(
      { ok: false, reason: message },
      { status: 500 }
    );
  }
}