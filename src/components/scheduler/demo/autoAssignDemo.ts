/* ======================================================================
   autoAssignDemo.ts (DEMO)
   - Deterministic auto-assign simulation for Scheduler workspace UI
   - No backend needed; mutates a cloned state and returns next state + summary
   - STRICT TYPES: no `any`
   ====================================================================== */

export type Slot = Record<string, unknown>;
export type Worker = Record<string, unknown>;

export type SchedulerState = {
  slots?: Slot[];
  workers?: Worker[];
  week?: Record<string, unknown>;
  meta?: Record<string, unknown>;
  [k: string]: unknown;
};

type AutoAssignResult = {
  state: SchedulerState;
  summaryMarkdown: string;
  assignedCount: number;
  remainingUnassigned: number;
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function getString(v: unknown): string | null {
  return typeof v === "string" ? v : null;
}

function getArr(v: unknown): unknown[] | null {
  return Array.isArray(v) ? v : null;
}

function cloneJson<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T;
}

/* =========================================================
   Helpers
   ========================================================= */

function slotIsUnassigned(s: Slot): boolean {
  const st = (getString(s["status"]) ?? "").toUpperCase();
  return st === "" || st === "UNASSIGNED" || st === "OPEN" || st === "EMPTY";
}

function workerIsAvailableForSlot(w: Worker, slot: Slot): boolean {
  const outletId = getString(slot["outlet_id"]) ?? getString(slot["outlet"]) ?? "";
  const dow = (getString(slot["dow"]) ?? "").toUpperCase();
  const role = (getString(slot["role"]) ?? "").toUpperCase();

  const banned = getArr(w["banned_outlets"])?.map((x) => String(x)) ?? [];
  if (outletId && banned.includes(outletId)) return false;

  const offDays =
    getArr(w["off_days"])?.map((x) => String(x).toUpperCase()) ?? [];
  if (dow && offDays.includes(dow)) return false;

  const workerRoles =
    getArr(w["roles"])?.map((x) => String(x).toUpperCase()) ?? [];
  if (role && workerRoles.length && !workerRoles.includes(role)) return false;

  const requiresTraining = Boolean(slot["requires_training"]);
  const trained =
    getArr(w["trained_outlets"])?.map((x) => String(x)) ?? [];

  if (requiresTraining && outletId && !trained.includes(outletId)) return false;

  return true;
}

/* =========================================================
   Deterministic RNG
   ========================================================= */

function fnv1a32(input: string): number {
  let h = 0x811c9dc5;

  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }

  return h >>> 0;
}

function mulberry32(seed: number) {
  let t = seed >>> 0;

  return () => {
    t += 0x6d2b79f5;

    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);

    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/* =========================================================
   Safe week label extraction
   ========================================================= */

function getWeekLabel(state: SchedulerState): string | null {
  const week = state.week;

  if (!isRecord(week)) return null;

  const label = getString(week["label"]);
  return label;
}

/* =========================================================
   Auto Assign
   ========================================================= */

export function autoAssignDemo(
  stateRaw: SchedulerState,
  opts?: { seed?: string; maxAssign?: number }
): AutoAssignResult {

  const state = cloneJson(stateRaw ?? {});
  const slots = (state.slots ?? []) as Slot[];
  const workers = (state.workers ?? []) as Worker[];

  const seedStr =
    opts?.seed ??
    getWeekLabel(state) ??
    "demo-seed";

  const rnd = mulberry32(fnv1a32(seedStr));

  /* =========================================================
     Build fairness load
     ========================================================= */

  const loadByWorker: Record<string, number> = {};

  for (const s of slots) {
    const wid = getString(s["worker_id"]) ?? "";
    if (wid) {
      loadByWorker[wid] = (loadByWorker[wid] ?? 0) + 1;
    }
  }

  const unassigned = slots.filter(slotIsUnassigned);

  const maxAssign = Math.max(
    1,
    opts?.maxAssign ?? unassigned.length
  );

  /* =========================================================
     Deterministic shuffle
     ========================================================= */

  const order = unassigned
    .map((s) => ({ s, r: rnd() }))
    .sort((a, b) => a.r - b.r)
    .map((x) => x.s);

  let assignedCount = 0;

  const changes: Array<{
    slotId: string;
    workerId: string;
    workerName?: string;
  }> = [];

  for (const slot of order) {

    if (assignedCount >= maxAssign) break;

    const eligible = workers
      .filter((w) => workerIsAvailableForSlot(w, slot))
      .map((w) => {

        const id = getString(w["id"]) ?? "";
        const load = id ? loadByWorker[id] ?? 0 : 9999;

        return { w, id, load, r: rnd() };

      })
      .filter((x) => x.id);

    if (!eligible.length) continue;

    eligible.sort((a, b) => {
      if (a.load !== b.load) return a.load - b.load;
      return a.r - b.r;
    });

    const pick = eligible[0];
    const workerId = pick.id;

    slot["status"] = "ASSIGNED";
    slot["worker_id"] = workerId;

    const workerName = getString(pick.w["name"]) ?? undefined;

    if (workerName) {
      slot["worker_name"] = workerName;
    }

    loadByWorker[workerId] = (loadByWorker[workerId] ?? 0) + 1;

    assignedCount++;

    changes.push({
      slotId: getString(slot["id"]) ?? "(slot)",
      workerId,
      workerName,
    });
  }

  const remainingUnassigned =
    slots.filter(slotIsUnassigned).length;

  /* =========================================================
     Meta audit trail
     ========================================================= */

  const meta: Record<string, unknown> =
    isRecord(state.meta) ? { ...state.meta } : {};

  meta["last_auto_assign_at"] = new Date().toISOString();
  meta["last_auto_assign_assigned"] = assignedCount;
  meta["last_auto_assign_remaining"] = remainingUnassigned;
  meta["last_auto_assign_changes"] = changes;

  state.meta = meta;

  /* =========================================================
     Markdown summary
     ========================================================= */

  const lines: string[] = [];

  lines.push(`✅ **Auto Assign completed**`);
  lines.push(`- Assigned: **${assignedCount}**`);
  lines.push(`- Remaining unassigned: **${remainingUnassigned}**`);

  if (changes.length) {
    lines.push("");
    lines.push("**Sample assignments:**");

    for (const c of changes.slice(0, 6)) {
      lines.push(
        `- ${c.slotId}: ${c.workerId}${
          c.workerName ? ` (${c.workerName})` : ""
        }`
      );
    }
  }

  return {
    state,
    summaryMarkdown: lines.join("\n"),
    assignedCount,
    remainingUnassigned,
  };
}