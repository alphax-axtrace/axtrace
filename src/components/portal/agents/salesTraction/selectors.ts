/* ======================================================================
   src/components/portal/agents/salesTraction/selectors.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-05-11
   - ADD: Sales Traction selectors
   - ADD: movement pulse derivation
   - ADD: movement sorting helpers
   - KEEP: strict typing
   - KEEP: no any
   ====================================================================== */

import type {
  MovementPulse,
  SalesTractionItem,
} from "./types";

export function buildMovementPulse(
  items: SalesTractionItem[],
): MovementPulse {
  return {
    active: items.filter(
      (item) => item.status === "moving",
    ).length,

    slowing: items.filter(
      (item) =>
        item.status === "needs_movement" ||
        item.status === "follow_up_due",
    ).length,

    dormant: items.filter(
      (item) => item.status === "dormant",
    ).length,
  };
}

function getMovementPriority(
  item: SalesTractionItem,
): number {
  if (item.status === "needs_movement") {
    return 0;
  }

  if (item.status === "follow_up_due") {
    return 1;
  }

  if (item.status === "dormant") {
    return 2;
  }

  return 3;
}

export function sortMovementFeed(
  items: SalesTractionItem[],
): SalesTractionItem[] {
  return [...items].sort((a, b) => {
    const daysDiff =
      a.daysSinceMovement -
      b.daysSinceMovement;

    if (daysDiff !== 0) {
      return daysDiff;
    }

    const priorityDiff =
      getMovementPriority(a) -
      getMovementPriority(b);

    if (priorityDiff !== 0) {
      return priorityDiff;
    }

    return a.company.localeCompare(b.company);
  });
}

export function getDueItems(
  items: SalesTractionItem[],
): SalesTractionItem[] {
  return items.filter(
    (item) => item.status === "follow_up_due",
  );
}

export function getDormantItems(
  items: SalesTractionItem[],
): SalesTractionItem[] {
  return items.filter(
    (item) => item.status === "dormant",
  );
}

export function getMovementStatusKey(
  item: SalesTractionItem,
): string {
  if (item.status === "needs_movement") {
    return "salesTraction.status.noMovement";
  }

  if (item.status === "follow_up_due") {
    return "salesTraction.status.dueToday";
  }

  if (item.status === "dormant") {
    return "salesTraction.status.dormant";
  }

  return "salesTraction.status.movingWell";
}

export function getMovementActionKey(
  item: SalesTractionItem,
): string {
  if (item.status === "dormant") {
    return "salesTraction.action.revive";
  }

  if (item.status === "follow_up_due") {
    return "salesTraction.action.followUp";
  }

  if (item.status === "moving") {
    return "salesTraction.action.nextMove";
  }

  return "salesTraction.action.call";
}

export function getMovementAccentClass(
  item: SalesTractionItem,
): string {
  if (item.status === "needs_movement") {
    return "bg-red-600";
  }

  if (item.status === "follow_up_due") {
    return "bg-amber-500";
  }

  if (item.status === "dormant") {
    return "bg-purple-600";
  }

  return "bg-emerald-600";
}

export function getMovementStatusClass(
  item: SalesTractionItem,
): string {
  if (item.status === "needs_movement") {
    return "bg-red-50 text-red-700 ring-red-100";
  }

  if (item.status === "follow_up_due") {
    return "bg-amber-50 text-amber-700 ring-amber-100";
  }

  if (item.status === "dormant") {
    return "bg-purple-50 text-purple-700 ring-purple-100";
  }

  return "bg-emerald-50 text-emerald-700 ring-emerald-100";
}