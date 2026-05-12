"use client";

/* ======================================================================
   src/components/portal/agents/salesTraction/demo/useDemoSalesTractionData.ts
   ====================================================================== */

import { useMemo, useState } from "react";

import {
  SALES_TRACTION_DEMO_ITEMS,
  SALES_TRACTION_OWNERS,
} from "./demoData";

import {
  buildMovementPulse,
  sortMovementFeed,
} from "../selectors";

import type {
  MoveConversationInput,
  MovementAction,
  MovementPulseFilter,
  SalesTractionData,
  SalesTractionItem,
  SalesTractionScope,
} from "../types";

type UseDemoSalesTractionDataResult = {
  data: SalesTractionData;
  lastAction: string;
  selectedScopeId: string;
  setSelectedScopeId: (scopeId: string) => void;
  selectedPulseFilter: MovementPulseFilter;
  setSelectedPulseFilter: (filter: MovementPulseFilter) => void;
  moveConversation: (input: MoveConversationInput) => void;
};

function buildActionLabel(action: MovementAction): string {
  if (action === "call") return "Call";
  if (action === "whatsapp") return "WhatsApp";
  if (action === "email") return "Email";
  if (action === "linkedin") return "LinkedIn";
  if (action === "follow_up") return "Follow Up";

  return "Revive";
}

function buildScopes(items: SalesTractionItem[]): SalesTractionScope[] {
  return SALES_TRACTION_OWNERS.map((owner) => {
    const count =
      owner.id === "all"
        ? items.length
        : items.filter((item) => item.owner.id === owner.id).length;

    return {
      id: owner.id,
      label: `${owner.name} (${count})`,
    };
  }).filter((scope: SalesTractionScope) => {
    return scope.id === "all" || !scope.label.endsWith("(0)");
  });
}

function filterByScope(
  items: SalesTractionItem[],
  selectedScopeId: string,
): SalesTractionItem[] {
  if (selectedScopeId === "all") return items;

  return items.filter((item) => item.owner.id === selectedScopeId);
}

function filterByPulse(
  items: SalesTractionItem[],
  selectedPulseFilter: MovementPulseFilter,
): SalesTractionItem[] {
  if (selectedPulseFilter === "all") return items;

  if (selectedPulseFilter === "active") {
    return items.filter((item) => item.status === "moving");
  }

if (selectedPulseFilter === "slowing") {
  return items.filter(
    (item) =>
      item.status === "needs_movement" ||
      item.status === "follow_up_due",
  );
}

  return items.filter((item) => item.status === "dormant");
}

export function useDemoSalesTractionData(): UseDemoSalesTractionDataResult {
  const [items, setItems] = useState<SalesTractionItem[]>(
    SALES_TRACTION_DEMO_ITEMS,
  );

  const [selectedScopeId, setSelectedScopeId] = useState<string>("all");

  const [selectedPulseFilter, setSelectedPulseFilter] =
    useState<MovementPulseFilter>("all");

  const [lastAction, setLastAction] = useState<string>("");

  const scopes = useMemo(() => buildScopes(items), [items]);

  const scopedItems = useMemo(
    () => filterByScope(items, selectedScopeId),
    [items, selectedScopeId],
  );

  const visibleItems = useMemo(
    () => filterByPulse(scopedItems, selectedPulseFilter),
    [scopedItems, selectedPulseFilter],
  );

  const sortedItems = useMemo(
    () => sortMovementFeed(visibleItems),
    [visibleItems],
  );

  const pulse = useMemo(
    () => buildMovementPulse(scopedItems),
    [scopedItems],
  );

  function moveConversation(input: MoveConversationInput): void {
    const actionLabel = buildActionLabel(input.action);

    setItems((current) =>
      current.map((item) =>
        item.id === input.id
          ? {
              ...item,
              status: "moving",
              daysSinceMovement: 0,
              lastMove: `${actionLabel} logged just now`,
              suggestedNextMove: "Set next follow-up",
            }
          : item,
      ),
    );

    setLastAction(`${actionLabel} logged. Conversation is moving again.`);
  }

  return {
    data: {
      items: sortedItems,
      pulse,
      scopes,
      selectedScopeId,
      selectedPulseFilter,
    },
    lastAction,
    selectedScopeId,
    setSelectedScopeId,
    selectedPulseFilter,
    setSelectedPulseFilter,
    moveConversation,
  };
}