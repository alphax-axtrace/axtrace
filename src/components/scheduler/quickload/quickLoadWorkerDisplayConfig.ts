import type { QuickLoadWorker } from "./types";

export type QuickLoadWorkerDisplayField =
  | "employer"
  | "employmentType"
  | "assignmentMode"
  | "permitType"
  | "name"
  | "address"
  | "school"
  | "referral";

const DEFAULT_WORKER_DISPLAY_FIELDS: QuickLoadWorkerDisplayField[] = [
  "name",
  "employer",
  "employmentType",
  "assignmentMode",
  "permitType",
  "address",
  "school",
];

const TENANT_WORKER_DISPLAY_FIELDS: Record<
  string,
  QuickLoadWorkerDisplayField[]
> = {
  infinix: [
    "employer",
    "employmentType",
    "assignmentMode",
    "permitType",
    "name",
    "address",
    "school",
    "referral",
  ],
};

export function buildQuickLoadWorkerDisplayLabel(
  worker: QuickLoadWorker,
  tenantId: string,
): string {
  const fields =
    TENANT_WORKER_DISPLAY_FIELDS[tenantId] ?? DEFAULT_WORKER_DISPLAY_FIELDS;

  return fields
    .map((field) => worker[field])
    .filter(Boolean)
    .join(" - ");
}
