/**
 * CHANGELOG
 * ----------------------------------------------------------------------
 * 2026-03-18
 * - Initial Scheduler API client aligned with Claims Gateway pattern
 * - Uses shared AXTRACE_API_BASE with /scheduler namespace
 * - Uses explicit routes (no root) to avoid API Gateway ambiguity
 * - Supports:
 *   - GET /scheduler/list
 *   - POST /scheduler/run
 *   - GET /scheduler/master
 * - Keeps legacy fallback (/api/scheduler) for local dev
 * - Mirrors claims api.ts structure for consistency
 */

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null;
}

async function parseJsonSafe(res: Response): Promise<unknown> {
  const text = await res.text();

  if (!text) return null;

  try {
    const parsed = JSON.parse(text);

    // unwrap API Gateway lambda proxy
    if (
      parsed &&
      typeof parsed === "object" &&
      "body" in parsed &&
      typeof parsed.body === "string"
    ) {
      try {
        return JSON.parse(parsed.body);
      } catch {
        return parsed.body;
      }
    }

    return parsed;
  } catch {
    return null;
  }
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (!isRecord(payload)) return fallback;

  const reason = payload.reason;
  if (typeof reason === "string" && reason.trim()) return reason;

  const message = payload.message;
  if (typeof message === "string" && message.trim()) return message;

  const error = payload.error;
  if (typeof error === "string" && error.trim()) return error;

  return fallback;
}

/* =========================================================
   CONFIG
========================================================= */

const LEGACY_BASE = "/api/scheduler";

const USE_SCHEDULER_GATEWAY =
  process.env.NEXT_PUBLIC_USE_SCHEDULER_GATEWAY === "true";

const SHARED_API_BASE =
  process.env.NEXT_PUBLIC_AXTRACE_API_BASE ||
  process.env.AX_CACHE_API_BASE ||
  "";

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

function getGatewayApiBase(): string {
  return trimTrailingSlash(SHARED_API_BASE);
}

function getSchedulerBase(): string {
  return `${getGatewayApiBase()}/scheduler`;
}

function buildUrl(mode: "legacy" | "gateway", path: string): string {
  if (mode === "gateway") {
    return `${getSchedulerBase()}${path}`;
  }
  return `${LEGACY_BASE}${path}`;
}

function getMode(): "legacy" | "gateway" {
  if (USE_SCHEDULER_GATEWAY && getGatewayApiBase().trim()) {
    return "gateway";
  }
  return "legacy";
}

/* =========================================================
   TYPES (MVP SAFE)
========================================================= */

export type SchedulerItem = {
  id: string;
  workerId?: string;
  location?: string;
  date?: string;
  shift?: string;
};

export type SchedulerListResult = {
  ok: boolean;
  items: SchedulerItem[];
};

export type SchedulerRunInput = {
  workspace?: string;
  date?: string;
};

export type SchedulerRunResult = {
  ok: boolean;
  items: SchedulerItem[];
};

export type SchedulerMasterResult = {
  ok: boolean;
  workers?: unknown[];
  locations?: unknown[];
};

/* =========================================================
   API FUNCTIONS
========================================================= */

export async function listSchedules(): Promise<SchedulerListResult> {
  const mode = getMode();

  const url =
    mode === "gateway"
      ? buildUrl("gateway", "/list")
      : buildUrl("legacy", "/list");

  const res = await fetch(url, {
    method: "GET",
    cache: "no-store",
  });

  const data = await parseJsonSafe(res);
  const obj = isRecord(data) ? data : null;

  if (!res.ok) {
    throw new Error(extractErrorMessage(data, "Failed to list schedules"));
  }

  return {
    ok: Boolean(obj?.ok),
    items: Array.isArray(obj?.items)
      ? (obj.items as SchedulerItem[])
      : [],
  };
}

export async function runScheduler(
  input: SchedulerRunInput
): Promise<SchedulerRunResult> {
  const mode = getMode();

  const url =
    mode === "gateway"
      ? buildUrl("gateway", "/run")
      : buildUrl("legacy", "/run");

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  const data = await parseJsonSafe(res);
  const obj = isRecord(data) ? data : null;

  if (!res.ok) {
    throw new Error(extractErrorMessage(data, "Scheduler run failed"));
  }

  return {
    ok: Boolean(obj?.ok),
    items: Array.isArray(obj?.items)
      ? (obj.items as SchedulerItem[])
      : [],
  };
}

export async function getSchedulerMaster(): Promise<SchedulerMasterResult> {
  const mode = getMode();

  const url =
    mode === "gateway"
      ? buildUrl("gateway", "/master")
      : buildUrl("legacy", "/master");

  const res = await fetch(url, {
    method: "GET",
    cache: "no-store",
  });

  const data = await parseJsonSafe(res);
  const obj = isRecord(data) ? data : null;

  if (!res.ok) {
    throw new Error(
      extractErrorMessage(data, "Failed to load scheduler master data")
    );
  }

  return {
    ok: Boolean(obj?.ok),
    workers: Array.isArray(obj?.workers) ? obj.workers : [],
    locations: Array.isArray(obj?.locations) ? obj.locations : [],
  };
}