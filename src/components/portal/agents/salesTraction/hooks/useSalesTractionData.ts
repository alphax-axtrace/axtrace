"use client";

/* ======================================================================
   src/components/portal/agents/salesTraction/hooks/useSalesTractionData.ts
   ====================================================================== */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { SALES_TRACTION_OWNERS } from "../demo/demoData";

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

type SalesTractionCursor = {
  pk: string;
  sk: string;
};

type SalesTractionBackendItem = {
  company?: string;
  company_key?: string;
  industry?: string;
  movement_status?: string;
  owner?: string;
  owner_key?: string;
  sales_owner_code?: string;
  last_follow_up_at?: string;
  next_follow_up_at?: string;
  sk?: string;
};

type SalesTractionBackendResponse = {
  ok: boolean;
  data?: {
    items?: SalesTractionBackendItem[];
    next_cursor?: SalesTractionCursor;
    has_more?: boolean;
  };
  error?: string;
};

type UseSalesTractionDataResult = {
  data: SalesTractionData;

  lastAction: string;

  selectedScopeId: string;

  setSelectedScopeId: (
    scopeId: string,
  ) => void;

  selectedPulseFilter: MovementPulseFilter;

  setSelectedPulseFilter: (
    filter: MovementPulseFilter,
  ) => void;

  moveConversation: (
    input: MoveConversationInput,
  ) => void;

  loading: boolean;

  loadingMore: boolean;

  error: string;

  hasMore: boolean;

  loadMore: () => void;

  refresh: () => void;
};

const PAGE_LIMIT = 25;
const AUTO_LOAD_DELAY_MS = 350;

function normalize(value?: string): string {
  return String(value || "").trim();
}

function buildActionLabel(action: MovementAction): string {
  if (action === "call") return "Call";
  if (action === "whatsapp") return "WhatsApp";
  if (action === "email") return "Email";
  if (action === "linkedin") return "LinkedIn";
  if (action === "follow_up") return "Follow Up";

  return "Revive";
}

function buildScopes(items: SalesTractionItem[]): SalesTractionScope[] {
  const ownerMap = new Map<string, string>();

  SALES_TRACTION_OWNERS.forEach((owner) => {
    ownerMap.set(owner.id, owner.name);
  });

  items.forEach((item) => {
    if (!ownerMap.has(item.owner.id)) {
      ownerMap.set(item.owner.id, item.owner.name);
    }
  });

  return Array.from(ownerMap.entries())
    .map(([id, name]) => {
      const count =
        id === "all"
          ? items.length
          : items.filter((item) => item.owner.id === id).length;

      return {
        id,
        label: `${name} (${count})`,
      };
    })
    .filter((scope) => scope.id === "all" || !scope.label.endsWith("(0)"));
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
  if (selectedPulseFilter === "all") {
    return items;
  }

  if (selectedPulseFilter === "active") {
    return items.filter(
      (item) => item.status === "moving",
    );
  }

if (selectedPulseFilter === "slowing") {
  return items.filter(
    (item) =>
      item.status === "needs_movement" ||
      item.status === "follow_up_due",
  );
}

  return items.filter(
    (item) =>
      item.status === "dormant",
  );
}
function mapBackendStatus(
  movementStatus?: string,
): SalesTractionItem["status"] {
  const status = normalize(movementStatus).toLowerCase();

  if (status === "active") return "moving";

  return "dormant";
}

function daysSince(dateValue?: string): number {
  const value = normalize(dateValue);
  if (!value) return 999;

  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return 999;

  const today = new Date();

  const todayUtc = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );

  const valueUtc = Date.UTC(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );

  return Math.max(0, Math.floor((todayUtc - valueUtc) / 86_400_000));
}
function buildInitials(value: string): string {
  const words = value
    .split(/\s+/)
    .map((word) => word.trim())
    .filter(Boolean);

  if (words.length === 0) return "??";

  return words
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}
function mapBackendItem(item: SalesTractionBackendItem): SalesTractionItem {
  const company = normalize(item.company) || "Unknown Company";
  const companyKey = normalize(item.company_key) || company.toLowerCase();
  const ownerCode = normalize(item.sales_owner_code);
  const ownerKey = ownerCode || normalize(item.owner_key) || "unknown";
  const ownerName = ownerCode || normalize(item.owner) || "Unassigned";
  const lastFollowUpAt = normalize(item.last_follow_up_at);
  const nextFollowUpAt = normalize(item.next_follow_up_at);

return {
  id: normalize(item.sk) || `${companyKey}__${ownerKey}`,
  company,
  initials: buildInitials(company),
  industry: normalize(item.industry) || "Unknown",
  painSignal: normalize(item.industry) || "Needs movement",
  status: mapBackendStatus(item.movement_status),
  owner: {
    id: ownerKey,
    name: ownerName,
    type: "sales",
  },
  daysSinceMovement: daysSince(lastFollowUpAt),
  lastMove: lastFollowUpAt
    ? `Last follow-up on ${lastFollowUpAt}`
    : "No recent follow-up",
  suggestedNextMove: nextFollowUpAt
    ? `Next follow-up on ${nextFollowUpAt}`
    : "Set next follow-up",
};
}

async function fetchPage(
  cursor?: SalesTractionCursor,
): Promise<SalesTractionBackendResponse> {
  const response = await fetch("/api/ax-cru/run", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    cache: "no-store",
    body: JSON.stringify({
      agent: "sales_traction",
      entity: "account",
      action: "list",
      payload: {
        limit: PAGE_LIMIT,
        view: "compact",
        ...(cursor ? { cursor } : {}),
      },
    }),
  });

  return (await response.json()) as SalesTractionBackendResponse;
}

export function useSalesTractionData(): UseSalesTractionDataResult {
  const mountedRef = useRef<boolean>(false);
  const nextCursorRef = useRef<SalesTractionCursor | undefined>(undefined);

  const [items, setItems] = useState<SalesTractionItem[]>([]);
  const [selectedScopeId, setSelectedScopeId] = useState<string>("all");
  const [
  selectedPulseFilter,
  setSelectedPulseFilter,
] = useState<MovementPulseFilter>("all");
  const [lastAction, setLastAction] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [hasMore, setHasMore] = useState<boolean>(false);

  const scopes = useMemo(() => buildScopes(items), [items]);

const visibleItems = useMemo(() => {
  const scopedItems =
    filterByScope(
      items,
      selectedScopeId,
    );

  return filterByPulse(
    scopedItems,
    selectedPulseFilter,
  );
}, [
  items,
  selectedScopeId,
  selectedPulseFilter,
]);

  const sortedItems = useMemo(
    () => sortMovementFeed(visibleItems),
    [visibleItems],
  );

const pulse = useMemo(() => {
  const scopedItems =
    filterByScope(
      items,
      selectedScopeId,
    );

  return buildMovementPulse(
    scopedItems,
  );
}, [
  items,
  selectedScopeId,
]);

  const loadPage = useCallback(async (mode: "refresh" | "more") => {
    try {
      if (mode === "refresh") {
        setLoading(true);
        nextCursorRef.current = undefined;
      } else {
        setLoadingMore(true);
      }

      setError("");

      const result = await fetchPage(
        mode === "more" ? nextCursorRef.current : undefined,
      );

      if (!result.ok) {
        setError(result.error || "Failed to load Sales Traction data");
        return;
      }

      const mappedItems = (result.data?.items || []).map(mapBackendItem);

      setItems((current) =>
        mode === "more" ? [...current, ...mappedItems] : mappedItems,
      );

      setHasMore(Boolean(result.data?.has_more));
      nextCursorRef.current = result.data?.next_cursor;
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Failed to load Sales Traction data",
      );
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    if (mountedRef.current) return;

    mountedRef.current = true;
    void loadPage("refresh");
  }, [loadPage]);

  useEffect(() => {
    if (!hasMore || loading || loadingMore) return;

    const timer = window.setTimeout(() => {
      void loadPage("more");
    }, AUTO_LOAD_DELAY_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [hasMore, loading, loadingMore, loadPage]);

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
    loading,
    loadingMore,
    error,
    hasMore,
    loadMore: () => {
      void loadPage("more");
    },
    refresh: () => {
      void loadPage("refresh");
    },
  };
}