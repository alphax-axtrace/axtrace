export type WorkerDisplayField =
  | "employer"
  | "employmentType"
  | "assignmentMode"
  | "permitType"
  | "name"
  | "address"
  | "school"
  | "referral";

export type WorkerDisplayInput = Partial<
  Record<WorkerDisplayField, string | undefined>
>;

const DEFAULT_WORKER_DISPLAY_FIELDS: WorkerDisplayField[] = [
  "name",
  "employer",
  "employmentType",
  "assignmentMode",
  "permitType",
  "address",
  "school",
];

const TENANT_WORKER_DISPLAY_FIELDS: Record<string, WorkerDisplayField[]> = {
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

function normalizeWorkerDisplayValue(
  field: WorkerDisplayField,
  value?: string,
): string {
  const normalized = (value ?? "").trim();

  if (!normalized) {
    return "";
  }

  if (field === "employmentType") {
    const key = normalized.toLowerCase();

    if (key === "full-time" || key === "full_time" || key === "ft") {
      return "FT";
    }

    if (key === "part-time" || key === "part_time" || key === "pt") {
      return "PT";
    }
  }

  return normalized;
}

export function buildWorkerDisplayLabel(
  worker: WorkerDisplayInput,
  tenantId: string,
): string {
  const tenant = tenantId.trim().toLowerCase();
  const fields =
    TENANT_WORKER_DISPLAY_FIELDS[tenant] ?? DEFAULT_WORKER_DISPLAY_FIELDS;

  return fields
    .map((field) => normalizeWorkerDisplayValue(field, worker[field]))
    .filter(Boolean)
    .join(" - ");
}
