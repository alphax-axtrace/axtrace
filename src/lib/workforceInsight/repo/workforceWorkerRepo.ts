type WorkerListItem = {
  worker_id?: string;
  workerId?: string;

  name?: string;
  worker_name?: string;
  workerName?: string;

  worker_type?: string;
  employment_type?: string;
  employmentType?: string;

  assignment_mode?: string;
  assignmentMode?: string;

  permit_type?: string;
  permitType?: string;

  employer?: string;
  address?: string;
  school?: string;
  referral?: string;

  status?: string;
  active?: boolean | string | number;
};

type WorkerListApiResponse = {
  ok?: boolean;
  items?: WorkerListItem[];
};

export type WorkforceEmploymentType = "full-time" | "part-time";

export type WorkforceWorkerMetaMap = Record<
  string,
  {
    name?: string;
    employmentType?: WorkforceEmploymentType;
    assignmentMode?: string;
    permitType?: string;
    employer?: string;
    address?: string;
    school?: string;
    referral?: string;
    status?: "active" | "inactive";
  }
>;

function normalizeText(value?: string): string | undefined {
  const normalized = (value ?? "").trim();
  return normalized || undefined;
}

function normalizeEmploymentType(
  value?: string,
): WorkforceEmploymentType | undefined {
  const normalized = (value ?? "").trim().toLowerCase();

  if (
    normalized === "full-time" ||
    normalized === "full_time" ||
    normalized === "ft"
  ) {
    return "full-time";
  }

  if (
    normalized === "part-time" ||
    normalized === "part_time" ||
    normalized === "pt"
  ) {
    return "part-time";
  }

  return undefined;
}

function normalizeWorkerStatus(
  value?: string | boolean | number,
): "active" | "inactive" {
  const normalized = String(value ?? "")
    .trim()
    .toLowerCase();

  if (normalized === "active" || normalized === "true" || normalized === "1") {
    return "active";
  }

  return "inactive";
}

export const workforceWorkerRepo = {
  async getEmploymentMap(
    tenantId?: string | null,
  ): Promise<WorkforceWorkerMetaMap> {
    const tenant = (tenantId ?? "").trim().toLowerCase();

    if (!tenant || tenant === "demo") {
      return {};
    }

    const response = await fetch(
      `/api/scheduler/master/worker/list?${new URLSearchParams({
        tenant_id: tenant,
      }).toString()}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      },
    );

    const json = (await response.json()) as WorkerListApiResponse;

    if (!response.ok || !json.ok || !Array.isArray(json.items)) {
      return {};
    }

    const map: WorkforceWorkerMetaMap = {};

    for (const item of json.items) {
      const workerId = (item.workerId ?? item.worker_id ?? "").trim();

      if (!workerId) {
        continue;
      }

      map[workerId] = {
        name: normalizeText(item.workerName ?? item.worker_name ?? item.name),
        employmentType: normalizeEmploymentType(
          item.employmentType ?? item.employment_type ?? item.worker_type,
        ),
        assignmentMode: normalizeText(
          item.assignmentMode ?? item.assignment_mode,
        ),
        permitType: normalizeText(item.permitType ?? item.permit_type),
        employer: normalizeText(item.employer),
        address: normalizeText(item.address),
        school: normalizeText(item.school),
        referral: normalizeText(item.referral),
        status: normalizeWorkerStatus(item.status ?? item.active),
      };
    }

    return map;
  },
};
