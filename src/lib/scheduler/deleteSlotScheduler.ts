/* ======================================================================
   src/lib/scheduler/deleteSlotScheduler.ts

   PURPOSE
   ----------------------------------------------------------------------
   Gateway-first delete slot scheduler proxy.

   DESIGN
   ----------------------------------------------------------------------
   - no direct DynamoDB access
   - no AWS SDK usage
   - resolves scheduler gateway from env
   - forwards request body to unified scheduler API
   - supports both /scheduler/delete-slot and /delete-slot upstream paths
   ====================================================================== */

export type DeleteSlotSchedulerResult = {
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
      reason: text,
    };
  }
}

export async function deleteSlotScheduler(
  req: Request
): Promise<DeleteSlotSchedulerResult> {
  const apiBase = resolveApiBase();

  if (!apiBase) {
    return {
      status: 500,
      body: {
        ok: false,
        reason: "Missing scheduler API base configuration",
      },
    };
  }

  const body = (await req.json()) as unknown;

  console.log("[deleteSlotScheduler][body]", body);

  const attempts: Array<{ path: string }> = [
    { path: "/scheduler/delete-slot" },
    { path: "/delete-slot" },
  ];

  let lastStatus = 500;
  let lastBody: unknown = {
    ok: false,
    reason: "Delete slot failed",
  };

  for (const attempt of attempts) {
    const upstreamUrl = `${apiBase}${attempt.path}`;

    console.log("[deleteSlotScheduler][upstreamRequest]", {
      upstreamUrl,
      body,
    });

    const response = await fetch(upstreamUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const data = await parseJsonSafe(response);

    console.log("[deleteSlotScheduler][upstreamResponse]", {
      upstreamUrl,
      status: response.status,
      ok: response.ok,
      body: data,
    });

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