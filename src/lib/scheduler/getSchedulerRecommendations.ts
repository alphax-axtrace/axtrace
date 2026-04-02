/* ======================================================================
   src/lib/scheduler/getSchedulerRecommendations.ts

   PURPOSE
   ----------------------------------------------------------------------
   Gateway-first scheduler recommendations proxy.

   DESIGN
   ----------------------------------------------------------------------
   - no direct DynamoDB access
   - no AWS SDK usage
   - supports both /scheduler/recommendations and /recommendations paths
   ====================================================================== */

export type GetSchedulerRecommendationsResult = {
  status: number;
  body: unknown;
};

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

function resolveApiBase(): string {
  return trimTrailingSlash(
    asString(
      process.env.AXTRACE_API_BASE ||
        process.env.NEXT_PUBLIC_AXTRACE_API_BASE ||
        process.env.AUTH_GATEWAY_BASE_URL ||
        process.env.NEXT_PUBLIC_AUTH_GATEWAY_BASE_URL
    )
  );
}

async function parseJsonSafe(res: Response): Promise<unknown> {
  const text = await res.text();

  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return {
      ok: false,
      items: [],
      reason: text,
    };
  }
}

export async function getSchedulerRecommendations(
  req: Request
): Promise<GetSchedulerRecommendationsResult> {
  const apiBase = resolveApiBase();

  if (!apiBase) {
    return {
      status: 500,
      body: {
        ok: false,
        items: [],
        reason: "Missing scheduler API base configuration",
      },
    };
  }

  const url = new URL(req.url);
  const tenantId = url.searchParams.get("tenant_id") ?? "";
  const workerId = url.searchParams.get("worker_id") ?? "";

  const attempts: Array<{ path: string }> = [
    { path: "/scheduler/recommendations" },
    { path: "/recommendations" },
  ];

  let lastStatus = 500;
  let lastBody: unknown = {
    ok: false,
    items: [],
    reason: "Recommendations failed",
  };

  for (const attempt of attempts) {
    const upstreamUrl = new URL(`${apiBase}${attempt.path}`);
    upstreamUrl.searchParams.set("tenant_id", tenantId);
    upstreamUrl.searchParams.set("worker_id", workerId);

    const response = await fetch(upstreamUrl.toString(), {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      cache: "no-store",
    });

    const data = await parseJsonSafe(response);

    lastStatus = response.status;
    lastBody = data;

    if (response.ok) {
      return {
        status: response.status,
        body: data,
      };
    }

    if (response.status !== 404 && response.status !== 403) {
      return {
        status: response.status,
        body: data,
      };
    }
  }

  return {
    status: lastStatus,
    body: lastBody,
  };
}