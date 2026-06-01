import type { AppKey } from "./apps";

export type SidebarRbacMode =
  | "off"
  | "enforced";

export type SidebarRbacInput = {
  mode?: SidebarRbacMode;
  role?: string | null;
  userAllowedAgents?: readonly AppKey[] | null;
};

type SidebarAccessKey = AppKey | "*";

export const SIDEBAR_RBAC_ENABLED_TENANTS = [
  "alphaxtec",
  "armstrong",
] as const;

const DEFAULT_ROLE_ACCESS: Record<
  string,
  readonly SidebarAccessKey[]
> = {
  admin: ["*"],

  finance: [
    "finance_flow",
  ],

  sales: [
    "sales_traction",
  ],

  ops: [
    "scheduler",
    "workforce_insight",
  ],

  support: [
    "support_hub",
  ],
};

const TENANT_ROLE_ACCESS: Record<
  string,
  Record<string, readonly SidebarAccessKey[]>
> = {
  armstrong: {
    admin: ["*"],

    ops: [
      "control_tower",
      "support_hub",
    ],

    support: [
      "support_hub",
    ],
  },

  alphaxtec: {
    admin: ["*"],

    finance: [
      "finance_flow",
      "support_hub",
    ],

    sales: [
      "scheduler",
      "sales_traction",
      "support_hub",
    ],

    marketing: [
      "sales_traction",
      "support_hub",
    ],

    support: [
      "finance_flow",
      "sales_traction",
      "support_hub",
    ],

    ops: [
      "scheduler",
      "workforce_insight",
    ],
  },
};

function normalizeRole(
  role?: string | null
): string {
  return String(role || "")
    .trim()
    .toLowerCase();
}

export function isSidebarRbacEnabled(
  tenant: string
): boolean {
  return SIDEBAR_RBAC_ENABLED_TENANTS.includes(
    tenant as (typeof SIDEBAR_RBAC_ENABLED_TENANTS)[number]
  );
}

function resolveRoleAccess(
  tenant: string,
  role: string
): readonly SidebarAccessKey[] | undefined {
  const tenantConfig =
    TENANT_ROLE_ACCESS[tenant];

  if (
    tenantConfig &&
    tenantConfig[role]
  ) {
    return tenantConfig[role];
  }

  return DEFAULT_ROLE_ACCESS[role];
}

export function applySidebarRbac(params: {
  tenant: string;
  tenantAllowed: readonly AppKey[];
  rbac?: SidebarRbacInput;
}): AppKey[] {
  const {
    tenant,
    tenantAllowed,
    rbac,
  } = params;

  const mode =
    rbac?.mode ?? "off";

  if (
    mode === "off" ||
    !isSidebarRbacEnabled(tenant)
  ) {
    return [...tenantAllowed];
  }

  const role =
    normalizeRole(rbac?.role);

  if (!role) {
    return [...tenantAllowed];
  }

  const roleAllowed =
    resolveRoleAccess(
      tenant,
      role
    );

  if (!roleAllowed) {
    return [...tenantAllowed];
  }

  const roleAllowsAll =
    roleAllowed.includes("*");

  let filtered: AppKey[] =
    roleAllowsAll
      ? [...tenantAllowed]
      : tenantAllowed.filter(
          (key) =>
            roleAllowed.includes(key)
        );

  const userAllowedAgents =
    rbac?.userAllowedAgents ?? [];

  if (
    userAllowedAgents.length > 0
  ) {
    const allowedSet =
      new Set<AppKey>(
        userAllowedAgents
      );

    filtered = filtered.filter(
      (key) =>
        allowedSet.has(key)
    );
  }

  return filtered;
}