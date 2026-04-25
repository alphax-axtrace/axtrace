// src/components/portal/sidebarBuilder.ts

import { AGENT_REGISTRY } from "./agentRegistry";
import type { AgentDefinition, AgentGroup } from "./agentRegistry";
import { TENANT_PINNED, TENANT_POLICY } from "./tenantPolicy";
import type { AppKey } from "./apps";

type TenantKey = keyof typeof TENANT_POLICY;

export type SidebarModel = {
  pinned: AgentDefinition[];
  groups: Record<AgentGroup, AgentDefinition[]>;
};

function makeEmptyGroups(): Record<AgentGroup, AgentDefinition[]> {
  return {
    core: [],
    workforce: [],
    finance: [],
    facility: [],
    tools: [],
    platform: [],
  };
}

export function buildSidebar(
  tenant: TenantKey,
  pinnedOverride?: AppKey[]
): SidebarModel {
  const allowed = TENANT_POLICY[tenant];
  const pinnedKeys = pinnedOverride ?? TENANT_PINNED[tenant] ?? [];
  const pinnedSet = new Set(pinnedKeys);

  const pinned: AgentDefinition[] = [];
  const groups = makeEmptyGroups();

  pinnedKeys.forEach((key) => {
    if (!allowed.includes(key)) return;
    pinned.push(AGENT_REGISTRY[key]);
  });

  allowed.forEach((key) => {
    if (pinnedSet.has(key)) return;

    const agent = AGENT_REGISTRY[key];
    groups[agent.group].push(agent);
  });

  return { pinned, groups };
}