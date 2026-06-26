// src/components/portal/sidebarBuilder.ts

import { AGENT_REGISTRY } from "./agentRegistry";
import type { AgentDefinition, AgentGroup } from "./agentRegistry";
import { TENANT_PINNED, TENANT_POLICY } from "./tenantPolicy";
import type { AppKey } from "./apps";
import { applySidebarRbac, type SidebarRbacInput } from "./sidebarRbac";

type TenantKey = keyof typeof TENANT_POLICY;

export type SidebarModel = {
  pinned: AgentDefinition[];
  groups: Record<AgentGroup, AgentDefinition[]>;
};

function makeEmptyGroups(): Record<AgentGroup, AgentDefinition[]> {
  return {
    home: [],
    monitor: [],
    investigate: [],
    operate: [],
    knowledge: [],
  };
}

export function buildSidebar(
  tenant: TenantKey | null,
  pinnedOverride?: AppKey[],
  rbac?: SidebarRbacInput,
): SidebarModel {
  if (!tenant) {
    return {
      pinned: [],
      groups: makeEmptyGroups(),
    };
  }

  const tenantAllowed = TENANT_POLICY[tenant];

  const allowed = applySidebarRbac({
    tenant,
    tenantAllowed,
    rbac,
  });

  const allowedSet = new Set<AppKey>(allowed);

  const pinnedKeys = pinnedOverride ?? TENANT_PINNED[tenant] ?? [];

  const pinned: AgentDefinition[] = [];
  const pinnedKeySet = new Set<AppKey>();

  const groups = makeEmptyGroups();

  pinnedKeys.forEach((key) => {
    if (!allowedSet.has(key)) {
      return;
    }

    const agent = AGENT_REGISTRY[key];

    if (!agent) {
      return;
    }

    pinned.push(agent);
    pinnedKeySet.add(key);
  });

  allowed.forEach((key) => {
    if (pinnedKeySet.has(key)) {
      return;
    }

    const agent = AGENT_REGISTRY[key];

    if (!agent) {
      return;
    }

    groups[agent.group].push(agent);
  });

  return {
    pinned,
    groups,
  };
}

export function getSidebarAppKeys(model: SidebarModel): AppKey[] {
  const keys: AppKey[] = [];

  model.pinned.forEach((agent) => {
    if (!keys.includes(agent.key)) {
      keys.push(agent.key);
    }
  });

  const groupOrder: AgentGroup[] = [
    "home",
    "monitor",
    "investigate",
    "operate",
    "knowledge",
  ];

  groupOrder.forEach((group) => {
    model.groups[group].forEach((agent) => {
      if (!keys.includes(agent.key)) {
        keys.push(agent.key);
      }
    });
  });

  return keys;
}
