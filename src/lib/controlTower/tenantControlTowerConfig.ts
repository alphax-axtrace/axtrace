import type { ControlTowerDomain, ControlTowerTenantConfig } from "./types";

export const CONTROL_TOWER_TENANT_CONFIG: Record<
  string,
  Partial<Record<ControlTowerDomain, ControlTowerTenantConfig>>
> = {
  armstrong: {
    mes: {
      tenantId: "armstrong",
      domain: "mes",
      adapter: "control_tower_cru",
      fallbackAdapter: "mes_json_snapshot",
      snapshotPath: "/data/armstrong/mes_control_tower",
    },

    quality_work_center: {
      tenantId: "armstrong",
      domain: "quality_work_center",
      adapter: "control_tower_quality_cru",
      fallbackAdapter: "control_tower_cru",
    },

    availability: {
      tenantId: "armstrong",
      domain: "availability",
      adapter: "control_tower_availability_cru",
      fallbackAdapter: "control_tower_cru",
    },
  },
};

export function getControlTowerTenantConfig(
  tenantId: string,
  domain: ControlTowerDomain,
): ControlTowerTenantConfig | null {
  return CONTROL_TOWER_TENANT_CONFIG[tenantId]?.[domain] ?? null;
}
