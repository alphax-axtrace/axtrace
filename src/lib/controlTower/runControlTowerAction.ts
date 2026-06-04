import { resolveControlTowerAdapter } from "./adapterSelector";
import type {
  ControlTowerAdapter,
  ControlTowerRunInput,
  ControlTowerRunResult,
} from "./types";

async function runWithAdapter(
  adapter: ControlTowerAdapter,
  input: ControlTowerRunInput
): Promise<ControlTowerRunResult> {
  const { action, filters } = input;

  if (action === "overview") {
    const data = await adapter.getOverview();
    return { ok: true, data };
  }

  if (action === "trace") {
    if (!filters?.plantId || !filters?.workCenterCode) {
      return { ok: false, error: "missing_filters" };
    }

    const data = await adapter.getTrace({
      plantId: filters.plantId,
      workCenterCode: filters.workCenterCode,
      mitemCode: filters.mitemCode,
      dateFrom: filters.dateFrom,
      dateTo: filters.dateTo,
      moCode: filters.moCode,
      maskOperator: true,
    });

    return { ok: true, data };
  }

  return { ok: false, error: "unsupported_action" };
}

export async function runControlTowerAction(
  input: ControlTowerRunInput
): Promise<ControlTowerRunResult> {
  const { tenantId, domain } = input;

  if (!tenantId) return { ok: false, error: "missing_tenant" };
  if (!domain) return { ok: false, error: "missing_domain" };

  try {
    const adapter = resolveControlTowerAdapter(tenantId, domain);
    return await runWithAdapter(adapter, input);
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "control_tower_failed",
    };
  }
}