import type {
  AxCruRunInput,
  AxCruRunResult,
} from "@/lib/axCru/types";

async function runPayrollCruAction(
  body: AxCruRunInput,
): Promise<AxCruRunResult> {
  const response = await fetch("/api/ax-cru/run", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "same-origin",
    cache: "no-store",
    body: JSON.stringify(body),
  });

  try {
    const result = (await response.json()) as AxCruRunResult;

    return {
      ...result,
      status: result.status ?? response.status,
    };
  } catch {
    return {
      ok: false,
      status: response.status,
      error: "Invalid Ax CRU response",
    };
  }
}

export { runPayrollCruAction };