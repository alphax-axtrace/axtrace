import { getControlTowerTenantConfig } from "./tenantControlTowerConfig";
import { createControlTowerCruAdapter } from "./adapters/controlTowerCruAdapter";
import { createMesJsonSnapshotAdapter } from "./adapters/mesJsonSnapshotAdapter";
import { createQualityWorkCenterAdapter } from "./adapters/qualityWorkCenterAdapter";
import { createAvailabilityCruAdapter } from "./adapters/controlTowerAvailabilityCruAdapter";
import type { ControlTowerAdapter, ControlTowerDomain } from "./types";

export function resolveControlTowerAdapter(
  tenantId: string,
  domain: ControlTowerDomain,
): ControlTowerAdapter {
  const config = getControlTowerTenantConfig(tenantId, domain);

  if (!config) {
    throw new Error(`No config for ${tenantId}/${domain}`);
  }

  if (config.adapter === "control_tower_cru") {
    return createControlTowerCruAdapter(tenantId);
  }

  if (config.adapter === "control_tower_quality_cru") {
    return createQualityWorkCenterAdapter(tenantId);
  }

  if (config.adapter === "control_tower_availability_cru") {
    return createAvailabilityCruAdapter(tenantId);
  }

  if (config.adapter === "mes_json_snapshot") {
    if (!config.snapshotPath) {
      throw new Error(`Missing snapshotPath for ${tenantId}/${domain}`);
    }

    return createMesJsonSnapshotAdapter(config.snapshotPath);
  }

  throw new Error(`Unsupported adapter: ${config.adapter}`);
}
