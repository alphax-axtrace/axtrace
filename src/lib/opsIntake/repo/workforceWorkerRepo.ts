type WorkerListItem = {
  worker_id?: string;
  workerId?: string;
  worker_type?: string;
  employmentType?: string;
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
    employmentType?: WorkforceEmploymentType;
    status?: "active" | "inactive";
  }
>;

function normalizeEmploymentType(
  value?: string
): WorkforceEmploymentType | null {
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

  return null;
}

function normalizeWorkerStatus(
  value?: string | boolean | number
): "active" | "inactive" {
  const normalized = String(value ?? "")
    .trim()
    .toLowerCase();

  if (
    normalized === "active" ||
    normalized === "true" ||
    normalized === "1"
  ) {
    return "active";
  }

  return "inactive";
}

export const workforceWorkerRepo = {
  async getEmploymentMap(
    tenantId?: string | null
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
      }
    );

    const json = (await response.json()) as WorkerListApiResponse;

    if (!response.ok || !json.ok || !Array.isArray(json.items)) {
      return {};
    }

    const map: WorkforceWorkerMetaMap = {};

    for (const item of json.items) {
      const workerId = (item.workerId ?? item.worker_id ?? "").trim();
      const employmentType = normalizeEmploymentType(
        item.employmentType ?? item.worker_type
      );
      const status = normalizeWorkerStatus(item.status ?? item.active);

      if (!workerId) {
        continue;
      }

      map[workerId] = {
        employmentType: employmentType ?? undefined,
        status,
      };
    }

    return map;
  },
};