import { resolveControlTowerAdapter } from "./adapterSelector";
import type {
  ControlTowerRunInput,
  ControlTowerRunResult,
} from "./types";

export async function runControlTowerAction(
  input: ControlTowerRunInput
): Promise<ControlTowerRunResult> {
  try {
    const { tenantId, domain, action, filters } = input;

    if (!tenantId) return { ok: false, error: "missing_tenant" };
    if (!domain) return { ok: false, error: "missing_domain" };

    const adapter = resolveControlTowerAdapter(tenantId, domain);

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
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error ? error.message : "control_tower_failed",
    };
  }
}