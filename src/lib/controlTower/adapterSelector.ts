import { getControlTowerTenantConfig } from "./tenantControlTowerConfig";
import { createMesJsonSnapshotAdapter } from "./adapters/mesJsonSnapshotAdapter";
import type { ControlTowerDomain } from "./types";

export function resolveControlTowerAdapter(
  tenantId: string,
  domain: ControlTowerDomain
) {
  const config = getControlTowerTenantConfig(tenantId, domain);

  if (!config) {
    throw new Error(`No config for ${tenantId}/${domain}`);
  }

  if (config.adapter === "mes_json_snapshot") {
    return createMesJsonSnapshotAdapter(config.snapshotPath);
  }

  throw new Error(`Unsupported adapter: ${config.adapter}`);
}