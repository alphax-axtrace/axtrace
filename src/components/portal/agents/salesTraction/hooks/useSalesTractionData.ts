"use client";

/* ======================================================================
   src/components/portal/agents/salesTraction/hooks/useSalesTractionData.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-05-11
   - ADD: Sales Traction MVP1 runtime hook
   - ADD: team/sales scope filtering
   - MOVE: demo data source to demo/demoData.ts
   - KEEP: strict typing
   - KEEP: no any
   - KEEP: future migration safe
   ====================================================================== */

import { useMemo, useState } from "react";

import {
  SALES_TRACTION_DEMO_ITEMS,
  SALES_TRACTION_OWNERS,
} from "../demo/demoData";
import {
  buildMovementPulse,
  sortMovementFeed,
} from "../selectors";

import type {
  MoveConversationInput,
  MovementAction,
  SalesTractionData,
  SalesTractionItem,
  SalesTractionScope,
} from "../types";
import { isDemoTenant } from "@/lib/tenant/isDemoTenant";

type UseSalesTractionDataResult = {
  data: SalesTractionData;
  lastAction: string;
  selectedScopeId: string;
  setSelectedScopeId: (scopeId: string) => void;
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
  }).filter((scope) => {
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

export function useSalesTractionData(): UseSalesTractionDataResult {
const [items, setItems] =
  useState<SalesTractionItem[]>(() =>
    isDemoTenant()
      ? SALES_TRACTION_DEMO_ITEMS
      : [],
  );

  const [selectedScopeId, setSelectedScopeId] = useState<string>("all");
  const [lastAction, setLastAction] = useState<string>("");

  const scopes = useMemo(() => buildScopes(items), [items]);

  const visibleItems = useMemo(
    () => filterByScope(items, selectedScopeId),
    [items, selectedScopeId],
  );

  const sortedItems = useMemo(
    () => sortMovementFeed(visibleItems),
    [visibleItems],
  );

  const pulse = useMemo(
    () => buildMovementPulse(visibleItems),
    [visibleItems],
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
    },
    lastAction,
    selectedScopeId,
    setSelectedScopeId,
    moveConversation,
  };
}