import type {
  ControlTowerDomain,
  ControlTowerTenantConfig,
} from "./types";

export const CONTROL_TOWER_TENANT_CONFIG: Record<
  string,
  Partial<Record<ControlTowerDomain, ControlTowerTenantConfig>>
> = {
  armstrong: {
    mes: {
      tenantId: "armstrong",
      domain: "mes",

      // MVP2 CRU Primary
      adapter: "control_tower_cru",

      // Emergency rollback path
      fallbackAdapter: "mes_json_snapshot",

      snapshotPath:
        "/data/armstrong/mes_control_tower",
    },
  },
};

export function getControlTowerTenantConfig(
  tenantId: string,
  domain: ControlTowerDomain
): ControlTowerTenantConfig | null {
  return (
    CONTROL_TOWER_TENANT_CONFIG[
      tenantId
    ]?.[domain] ?? null
  );
}