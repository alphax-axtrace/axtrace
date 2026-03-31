/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/workspace/utils/resolveWorkspaceUiVariant.ts

   PURPOSE
   ----------------------------------------------------------------------
   Resolve shared workspace UI presentation variant by tenant / mode.
   Keeps the new workspace shell consistent across demo, alphaxtec,
   and app multi-tenant while limiting demo-only controls.

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-31 — Workspace UI Unification
   - ADD: shared workspace UI variant resolver
   - ADD: demo-only story switcher gating
   - ADD: tenant badge support for alphaxtec and app tenants
   - KEEP: shared shell enabled for all tenants

   ====================================================================== */

export type WorkspaceUiVariant = {
  useSharedHeroShell: boolean;
  showStorySwitcher: boolean;
  tenantBadgeLabel: string | null;
};

export function resolveWorkspaceUiVariant(input: {
  tenantId: string;
  isDemoMode: boolean;
}): WorkspaceUiVariant {
  const tenantId = input.tenantId.trim().toLowerCase();

  if (input.isDemoMode || tenantId === "demo") {
    return {
      useSharedHeroShell: true,
      showStorySwitcher: true,
      tenantBadgeLabel: "Demo",
    };
  }

  if (tenantId === "alphaxtec") {
    return {
      useSharedHeroShell: true,
      showStorySwitcher: false,
      tenantBadgeLabel: "AlphaXTec",
    };
  }

  if (tenantId.length > 0) {
    return {
      useSharedHeroShell: true,
      showStorySwitcher: false,
      tenantBadgeLabel: tenantId,
    };
  }

  return {
    useSharedHeroShell: true,
    showStorySwitcher: false,
    tenantBadgeLabel: "App",
  };
}