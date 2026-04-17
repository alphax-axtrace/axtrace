/* ======================================================================
   src/lib/scheduler/publishSchedule.ts

   PURPOSE
   ----------------------------------------------------------------------
   Scheduler publish helper.

   This module:
   - validates scheduler publish input
   - computes publish summary
   - builds WhatsApp notification candidates
   - formats WhatsApp messages for worker shift notifications

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-10
   - Initial publish summary + notification candidate logic

   2026-03-12
   - UPDATE: simplified WhatsApp message format for better readability
   - ADD: short date formatter (Tue 12 Mar)
   - UPDATE: message now shows "Day Date Time — Outlet"
   - FIX: preserve worker mobile for notification candidates
   - FIX: restore workerNameMap for worker label resolution

   2026-04-17
   ----------------------------------------------------------------------
   - FIX: prevent duplicate notification candidates caused by duplicate slot entries
   - ADD: deduplication guard by slotId before returning notificationCandidates
   - IMPROVE: ensure publish output does not produce duplicate keys downstream
   - ADD: support UI projection states ("READY", "PENDING") in isAssigned()
   - FIX: align publish candidate detection with frontend display_state mapping
   ====================================================================== */

type PublishSlot = {
  id?: string
  status?: string
  assigned_worker_id?: string
  assigned_worker_label?: string
  outlet?: string
  outlet_name?: string
  shift?: string
  start?: string
  end?: string
  date?: string
  dow?: string | number
  day?: string
}

type PublishWorker = {
  id?: string
  name?: string
  phone?: string
}

type PublishState = {
  week?: {
    label?: string
    week_start?: string
  }
  workers?: PublishWorker[]
  slots?: PublishSlot[]
}

type PublishPolicy = Record<string, unknown>

export type SchedulerPublishInput = {
  outputJson?: {
    state?: PublishState
    policy?: PublishPolicy
    meta?: Record<string, unknown>
  }
}

export type SchedulerPublishSummary = {
  totalSlots: number
  assignedSlots: number
  unassignedSlots: number
}

export type SchedulerNotificationCandidate = {
  slotId: string
  workerId: string
  workerLabel: string
  weekLabel: string
  outlet: string
  shift: string
  day: string
  date?: string
  start?: string
  end?: string
  timeLabel: string
  messageText: string
  mobile?: string
}

export type SchedulerPublishResult = {
  weekLabel: string
  summary: SchedulerPublishSummary
  notificationCandidates: SchedulerNotificationCandidate[]
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

function asString(v: unknown): string {
  return typeof v === "string" ? v.trim() : ""
}

function isAssigned(slot: PublishSlot): boolean {
  const status = asString(slot.status).toUpperCase()

  if (status === "ASSIGNED") return true
  if (asString(slot.assigned_worker_id)) return true

  if (status === "READY") return true
  if (status === "PENDING") return true

  return false
}

function summarizeSlots(slots: PublishSlot[]): SchedulerPublishSummary {
  let assignedSlots = 0

  for (const slot of slots) {
    if (isAssigned(slot)) assignedSlots += 1
  }

  const totalSlots = slots.length
  const unassignedSlots = totalSlots - assignedSlots

  return {
    totalSlots,
    assignedSlots,
    unassignedSlots,
  }
}

function pickOutlet(slot: PublishSlot): string {
  return asString(slot.outlet_name) || asString(slot.outlet) || "Unknown Outlet"
}

function pickShift(slot: PublishSlot): string {
  return asString(slot.shift) || "Shift"
}

function pickDay(slot: PublishSlot): string {
  return asString(slot.day) || ""
}

function pickTimeLabel(slot: PublishSlot): string {
  const start = asString(slot.start)
  const end = asString(slot.end)

  if (start && end) return `${start}–${end}`
  if (start) return start
  if (end) return end

  return ""
}

function buildWorkerNameMap(workers: PublishWorker[]): Record<string, string> {
  const out: Record<string, string> = {}

  for (const w of workers) {
    const id = asString(w.id)
    const name = asString(w.name)
    if (!id) continue
    out[id] = name
  }

  return out
}

function buildWorkerMobileMap(workers: PublishWorker[]): Record<string, string> {
  const out: Record<string, string> = {}

  for (const w of workers) {
    const id = asString(w.id)
    const phone = asString(w.phone)
    if (!id || !phone) continue
    out[id] = phone
  }

  return out
}

function pickWorkerLabel(
  slot: PublishSlot,
  workerNameMap: Record<string, string>
): string {
  const explicit = asString(slot.assigned_worker_label)
  if (explicit) return explicit

  const workerId = asString(slot.assigned_worker_id)
  if (!workerId) return ""

  const workerName = workerNameMap[workerId] || ""
  if (workerName) return `${workerName}`

  return workerId
}

/* ---------------------------------------------------------
   Date formatter (Tue 12 Mar)
--------------------------------------------------------- */

function formatShortDate(dateText?: string): string {
  if (!dateText) return ""

  const d = new Date(dateText)
  if (Number.isNaN(d.getTime())) return ""

  const weekday = d.toLocaleDateString("en-US", { weekday: "short" })
  const day = d.getDate()
  const month = d.toLocaleDateString("en-US", { month: "short" })

  return `${weekday} ${day} ${month}`
}

/* ---------------------------------------------------------
   WhatsApp message builder
--------------------------------------------------------- */

function buildMessageText(input: {
  workerLabel: string
  outlet: string
  date?: string
  timeLabel: string
}): string {

  const shortDate = formatShortDate(input.date)

  return [
    "Infinix Scheduler",
    "",
    `${input.workerLabel}`,
    "",
    `${shortDate} ${input.timeLabel} — ${input.outlet}`,
    "",
    "Reply YES to confirm",
    "Reply NO if unavailable",
  ].join("\n")
}

export function publishSchedule(input: SchedulerPublishInput): SchedulerPublishResult {
  const outputJson = input.outputJson

  if (!isRecord(outputJson)) {
    throw new Error("Missing outputJson.")
  }

  const state = outputJson.state
  if (!isRecord(state)) {
    throw new Error("Missing outputJson.state.")
  }

  const week = isRecord(state.week) ? state.week : null
  const weekLabel = week ? asString(week.label) : ""

  const workersRaw = Array.isArray(state.workers) ? state.workers : []

  const workers: PublishWorker[] = workersRaw
    .filter((x) => isRecord(x))
    .map((x) => ({
      id: asString(x.id) || undefined,
      name: asString(x.name) || undefined,
      phone: asString(x.phone) || undefined,
    }))

  const workerNameMap = buildWorkerNameMap(workers)
  const workerMobileMap = buildWorkerMobileMap(workers)

  const slotsRaw = state.slots
  if (!Array.isArray(slotsRaw)) {
    throw new Error("Missing outputJson.state.slots.")
  }

  const slots: PublishSlot[] = slotsRaw
    .filter((x) => isRecord(x))
    .map((x) => ({
      id: asString(x.id) || undefined,
      status: asString(x.status) || undefined,
      assigned_worker_id: asString(x.assigned_worker_id) || undefined,
      assigned_worker_label: asString(x.assigned_worker_label) || undefined,
      outlet: asString(x.outlet) || undefined,
      outlet_name: asString(x.outlet_name) || undefined,
      shift: asString(x.shift) || undefined,
      start: asString(x.start) || undefined,
      end: asString(x.end) || undefined,
      date: asString(x.date) || undefined,
      day: asString(x.day) || undefined,
    }))

  const summary = summarizeSlots(slots)

  const rawNotificationCandidates: SchedulerNotificationCandidate[] = slots
    .filter((slot) => isAssigned(slot))
    .map((slot) => {
      const slotId = slot.id || ""
      const workerId = asString(slot.assigned_worker_id)

      const workerLabel = pickWorkerLabel(slot, workerNameMap)
      const outlet = pickOutlet(slot)
      const shift = pickShift(slot)
      const day = pickDay(slot)
      const timeLabel = pickTimeLabel(slot)

      const messageText = buildMessageText({
        workerLabel,
        outlet,
        date: slot.date,
        timeLabel,
      })

      return {
        slotId,
        workerId,
        workerLabel,
        weekLabel,
        outlet,
        shift,
        day,
        date: slot.date,
        start: asString(slot.start) || undefined,
        end: asString(slot.end) || undefined,
        timeLabel,
        messageText,
        mobile: workerMobileMap[workerId] || undefined,
      }
    })
    .filter((x) => x.slotId && x.workerId)

  const seenSlotIds = new Set<string>()

  const notificationCandidates: SchedulerNotificationCandidate[] =
    rawNotificationCandidates.filter((candidate) => {
      if (seenSlotIds.has(candidate.slotId)) {
        return false
      }

      seenSlotIds.add(candidate.slotId)
      return true
    })

  return {
    weekLabel,
    summary,
    notificationCandidates,
  }
}