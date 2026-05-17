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

import { buildMovementPulse } from "../selectors";

import type {
  MoveConversationInput,
  MovementAction,
  MovementPulseFilter,
  SalesTractionData,
  SalesTractionItem,
  SalesTractionScope,
} from "../types";

type FilterOption = {
  value: string;
  label: string;
};

type SalesTractionCursor = {
  pk: string;
  sk: string;
};

type SalesTractionBackendItem = {
  sk?: string;
  company?: string;
  company_key?: string;
  industry?: string;
  industry_group?: string;

  building?: string;
  building_block?: string;
  building_address?: string;

  movement_status?: string;
  movement_notes?: string;
  owner?: string;
  owner_key?: string;
  sales_owner_code?: string;

  last_follow_up_at?: string;
  next_follow_up_at?: string;

  operational_maturity?: string;
  operational_complexity?: string;
  icp_fit?: string;
  confidence_score?: number | string;
  ai_readiness_hint?: string;

  attack_angle?: string;
  recommended_axtrace_plan?: string;
  suggested_pain_points?: string;
  suggested_cta?: string;
  suggested_next_action?: string;

  operational_pain_signals?: string;
  manual_process_pain?: string;
  workforce_pain?: string;
  reporting_pain?: string;
  traceability_pain?: string;
  management_visibility_pain?: string;
  whatsapp_dependency?: string;

  who_feels_the_pain?: string;
  decision_maker_guess?: string;
  weekly_storytelling_summary?: string;

  field_visit_priority?: string;
  meeting_opportunity_score?: number | string;

  validation_status?: string;
  record_status?: string;
  source_key?: string;
  source_row_index?: number | string;
  job_id?: string;
};

type SalesTractionBackendResponse = {
  ok: boolean;
  data?: {
    items?: SalesTractionBackendItem[];
    next_cursor?: SalesTractionCursor;
    has_more?: boolean;
  };
  error?:
  | string
  | {
      code?: string;
      message?: string;
    };
};

type SalesTractionUpdateResponse = {
  ok: boolean;
  account?: SalesTractionBackendItem;
  updated?: SalesTractionBackendItem;
  data?: {
    item?: SalesTractionBackendItem;
    account?: SalesTractionBackendItem;
  };
  error?:
  | string
  | {
      code?: string;
      message?: string;
    };
  status?: number;
};

type MovementUpdates = {
  movement_status?: string;
  movement_notes?: string;
  last_follow_up_at?: string;
  next_follow_up_at?: string;
  suggested_next_action?: string;
};

type MovementEventInput = {
  event_type: MovementAction;
  note: string;
  source: "sales_traction_runtime";
  created_at: string;
  metadata: {
    company: string;
    company_key: string;
    previous_status: SalesTractionItem["status"];
  };
};

type UseSalesTractionDataResult = {
  data: SalesTractionData;
  lastAction: string;
  selectedScopeId: string;
  setSelectedScopeId: (scopeId: string) => void;
  selectedPulseFilter: MovementPulseFilter;
  setSelectedPulseFilter: (filter: MovementPulseFilter) => void;

  searchQuery: string;
  setSearchQuery: (value: string) => void;

  moveConversation: (input: MoveConversationInput) => void;

  pendingUpdates: Record<string, boolean>;
  updateErrors: Record<string, string | null>;

  loading: boolean;
  loadingMore: boolean;
  error: string;
  hasMore: boolean;
  loadMore: () => void;
  refresh: () => void;

  industryFilter: string;
  setIndustryFilter: (value: string) => void;

  buildingFilter: string;
  setBuildingFilter: (value: string) => void;

  focusFilter: string;
  setFocusFilter: (value: string) => void;

  industryOptions: FilterOption[];
  buildingOptions: FilterOption[];
  focusOptions: FilterOption[];
};

const PAGE_LIMIT = 25;
const AUTO_LOAD_DELAY_MS = 50;

function normalize(value?: string | number | null): string {
  return String(value ?? "").trim();
}
function resolveErrorMessage(
  error: unknown,
): string {
  if (typeof error === "string") {
    return error;
  }

  if (
    error &&
    typeof error === "object" &&
    "message" in error
  ) {
    const message = (error as { message?: unknown }).message;

    if (typeof message === "string") {
      return message;
    }
  }

  return "Unknown error";
}
function toNumber(value?: string | number): number | undefined {
  if (value === undefined || value === null || value === "") return undefined;

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function buildActionLabel(action: MovementAction): string {
  if (action === "visited") return "Visited";
  if (action === "call") return "Call";
  if (action === "whatsapp") return "WhatsApp";
  if (action === "email") return "Email";
  if (action === "linkedin") return "LinkedIn";
  if (action === "follow_up") return "Follow Up";
  if (action === "note") return "Note";
  if (action === "survey") return "Survey";
  if (action === "photo") return "Photo";

  return "Revive";
}

function buildScopes(items: SalesTractionItem[]): SalesTractionScope[] {
  const ownerMap = new Map<string, string>();

  ownerMap.set("all", "All");

  items.forEach((item) => {
    ownerMap.set(item.owner.id, item.owner.name);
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

function filterBySearch(
  items: SalesTractionItem[],
  searchQuery: string,
): SalesTractionItem[] {
  const query = normalize(searchQuery).toLowerCase();

  if (!query) return items;

  return items.filter((item) => {
    const searchable = [
      item.company,
      item.companyKey,
      item.industry,

      item.building,
      item.buildingBlock,
      item.buildingAddress,

      item.owner?.name,

      item.painSignal,
      item.attackAngle,
      item.recommendedAxtracePlan,
      item.suggestedPainPoints,
      item.suggestedNextAction,

      item.operationalPainSignals,
      item.manualProcessPain,
      item.workforcePain,
      item.reportingPain,
      item.traceabilityPain,
      item.managementVisibilityPain,
      item.whatsappDependency,

      item.whoFeelsThePain,
      item.decisionMakerGuess,
      item.weeklyStorytellingSummary,

      item.aiReadinessHint,
      item.operationalComplexity,
      item.operationalMaturity,

      item.validationStatus,
      item.recordStatus,
    ]
      .map((value) => value || "")
      .join(" ")
      .toLowerCase();

    return searchable.includes(query);
  });
}

function filterByIndustry(
  items: SalesTractionItem[],
  industryFilter: string,
): SalesTractionItem[] {
  if (industryFilter === "all") return items;

  return items.filter(
    (item) =>
      (item.industry || "").toLowerCase() === industryFilter.toLowerCase(),
  );
}

function filterByBuilding(
  items: SalesTractionItem[],
  buildingFilter: string,
): SalesTractionItem[] {
  if (buildingFilter === "all") return items;

  return items.filter(
    (item) =>
      (item.building || "").toLowerCase() === buildingFilter.toLowerCase(),
  );
}

function filterByFocus(
  items: SalesTractionItem[],
  focusFilter: string,
): SalesTractionItem[] {
  if (focusFilter === "all") return items;

  if (focusFilter === "ai_ready") {
    return items.filter((item) => !!item.aiReadinessHint);
  }

  if (focusFilter === "high_icp") {
    return items.filter((item) => {
      const icpFit = item.icpFit?.toLowerCase() || "";

      return icpFit === "high" || icpFit === "strong";
    });
  }

  if (focusFilter === "high_priority") {
    return items.filter(
      (item) =>
        (item.fieldVisitPriority?.toLowerCase() || "") === "high",
    );
  }

  if (focusFilter === "follow_up_due") {
    return items.filter((item) => item.status === "follow_up_due");
  }

  return items;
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

function mapBackendStatus(
  movementStatus?: string,
): SalesTractionItem["status"] {
  const status = normalize(movementStatus).toLowerCase();

  if (status === "active") return "moving";
  if (status === "moving") return "moving";
  if (status === "slowing") return "follow_up_due";
  if (status === "needs_movement") return "needs_movement";
  if (status === "follow_up_due") return "follow_up_due";
  if (status === "dormant") return "dormant";

  return "needs_movement";
}

function daysSince(dateValue?: string): number | null {
  const value = normalize(dateValue);
  if (!value) return null;

  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return null;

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

function buildPainSignal(item: SalesTractionBackendItem): string {
  return (
    normalize(item.operational_pain_signals) ||
    normalize(item.manual_process_pain) ||
    normalize(item.workforce_pain) ||
    normalize(item.reporting_pain) ||
    normalize(item.traceability_pain) ||
    normalize(item.management_visibility_pain) ||
    normalize(item.whatsapp_dependency) ||
    normalize(item.suggested_pain_points) ||
    "Operational follow-up required"
  );
}

function mapBackendItem(item: SalesTractionBackendItem): SalesTractionItem {
  const company = normalize(item.company) || "Unknown Company";
  const companyKey = normalize(item.company_key) || company.toLowerCase();

  const ownerCode = normalize(item.sales_owner_code);
  const ownerKey = ownerCode || normalize(item.owner_key) || "unassigned";
  const ownerName = ownerCode || normalize(item.owner) || "Unassigned";

  const lastFollowUpAt = normalize(item.last_follow_up_at);
  const nextFollowUpAt = normalize(item.next_follow_up_at);

  return {
    id: normalize(item.sk) || `${companyKey}__${ownerKey}`,
    company,
    companyKey,
    initials: buildInitials(company),
    industry:
      normalize(item.industry_group) ||
      normalize(item.industry) ||
      "Unknown",

    building: normalize(item.building),
    buildingBlock: normalize(item.building_block),
    buildingAddress: normalize(item.building_address),

    painSignal: buildPainSignal(item),
    status: mapBackendStatus(item.movement_status),

    owner: {
      id: ownerKey,
      name: ownerName,
      type: "sales",
    },

    daysSinceMovement: daysSince(lastFollowUpAt),

    lastMove: lastFollowUpAt
      ? `Last follow-up on ${lastFollowUpAt}`
      : normalize(item.movement_notes) || "No recent follow-up",

    suggestedNextMove:
      normalize(item.suggested_next_action) ||
      normalize(item.suggested_cta) ||
      (nextFollowUpAt
        ? `Next follow-up on ${nextFollowUpAt}`
        : "Set next follow-up"),

    movementStatus: normalize(item.movement_status),
    movementNotes: normalize(item.movement_notes),
    nextFollowUpAt,
    lastFollowUpAt,

    icpFit: normalize(item.icp_fit),
    confidenceScore: toNumber(item.confidence_score),
    aiReadinessHint: normalize(item.ai_readiness_hint),
    operationalComplexity: normalize(item.operational_complexity),
    operationalMaturity: normalize(item.operational_maturity),

    attackAngle: normalize(item.attack_angle),
    recommendedAxtracePlan: normalize(item.recommended_axtrace_plan),
    suggestedPainPoints: normalize(item.suggested_pain_points),
    suggestedCta: normalize(item.suggested_cta),
    suggestedNextAction: normalize(item.suggested_next_action),

    operationalPainSignals: normalize(item.operational_pain_signals),
    manualProcessPain: normalize(item.manual_process_pain),
    workforcePain: normalize(item.workforce_pain),
    reportingPain: normalize(item.reporting_pain),
    traceabilityPain: normalize(item.traceability_pain),
    managementVisibilityPain: normalize(item.management_visibility_pain),
    whatsappDependency: normalize(item.whatsapp_dependency),

    whoFeelsThePain: normalize(item.who_feels_the_pain),
    decisionMakerGuess: normalize(item.decision_maker_guess),
    weeklyStorytellingSummary: normalize(item.weekly_storytelling_summary),

    fieldVisitPriority: normalize(item.field_visit_priority),
    meetingOpportunityScore: toNumber(item.meeting_opportunity_score),

    validationStatus: normalize(item.validation_status),
    recordStatus: normalize(item.record_status),
    sourceKey: normalize(item.source_key),
    sourceRowIndex: toNumber(item.source_row_index),
    jobId: normalize(item.job_id),
  };
}

function mergeItems(
  current: SalesTractionItem[],
  incoming: SalesTractionItem[],
): SalesTractionItem[] {
  const merged = new Map<string, SalesTractionItem>();

  current.forEach((item) => {
    merged.set(item.id, item);
  });

  incoming.forEach((item) => {
    merged.set(item.id, item);
  });

  return Array.from(merged.values());
}
function buildCompanyKeyFallback(
  item: SalesTractionItem,
): string {
  return (
    normalize(item.companyKey) ||
    normalize(item.id).replace(/^ACCOUNT#/, "")
  );
}
function buildMovementUpdates(
  item: SalesTractionItem,
  action: MovementAction,
  actionLabel: string,
  today: string,
): MovementUpdates {
  const movementStatus =
    action === "follow_up"
      ? "follow_up_due"
      : action === "visited" ||
          action === "call" ||
          action === "whatsapp" ||
          action === "email" ||
          action === "linkedin" ||
          action === "survey"
        ? "moving"
        : item.movementStatus || item.status;

  return {
    movement_status: movementStatus || item.status,
    movement_notes: `${actionLabel} logged just now`,
    last_follow_up_at: today,
    suggested_next_action: "Set next follow-up",
  };
}

function applyOptimisticMovement(
  item: SalesTractionItem,
  action: MovementAction,
  actionLabel: string,
): SalesTractionItem {
  const nextStatus: SalesTractionItem["status"] =
    action === "follow_up"
      ? "follow_up_due"
      : action === "visited" ||
          action === "call" ||
          action === "whatsapp" ||
          action === "email" ||
          action === "linkedin" ||
          action === "survey"
        ? "moving"
        : item.status || "needs_movement";

  return {
    ...item,
    status: nextStatus,
    movementStatus: nextStatus,
    movementNotes: `${actionLabel} logged just now`,
    daysSinceMovement: 0,
    lastMove: `${actionLabel} logged just now`,
    suggestedNextMove: "Set next follow-up",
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
credentials: "same-origin",
cache: "no-store",
    body: JSON.stringify({
      agent: "sales_traction",
      entity: "account",
      action: "list",
      payload: {
        limit: PAGE_LIMIT,
        view: "mvp2a",
        ...(cursor ? { cursor } : {}),
      },
    }),
  });
console.log("[sales-traction] browser cookies", {
  cookie: document.cookie,
  origin: window.location.origin,
  host: window.location.host,
});
  return (await response.json()) as SalesTractionBackendResponse;
}

async function upsertMovement(
  item: SalesTractionItem,
  input: MoveConversationInput,
  updates: MovementUpdates,
  movementEvent: MovementEventInput,
): Promise<SalesTractionUpdateResponse> {
  const response = await fetch("/api/ax-cru/run", {
    method: "POST",
headers: {
  "Content-Type": "application/json",
},
credentials: "same-origin",
cache: "no-store",
    body: JSON.stringify({
      agent: "sales_traction",
      entity: "account",
      action: "upsert",
      payload: {
        input: {
          account_id: item.id,
          company_key: buildCompanyKeyFallback(item),
          updates,
          movement_event: movementEvent,
          action: input.action,
        },
      },
    }),
  });

  return (await response.json()) as SalesTractionUpdateResponse;
}

export function useSalesTractionData(): UseSalesTractionDataResult {
  const mountedRef = useRef<boolean>(false);
  const nextCursorRef = useRef<SalesTractionCursor | undefined>(undefined);
  const itemsRef = useRef<SalesTractionItem[]>([]);

  const [items, setItems] = useState<SalesTractionItem[]>([]);
  const [selectedScopeId, setSelectedScopeId] = useState<string>("all");
  const [selectedPulseFilter, setSelectedPulseFilter] =
    useState<MovementPulseFilter>("all");

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [industryFilter, setIndustryFilter] = useState<string>("all");
  const [buildingFilter, setBuildingFilter] = useState<string>("all");
  const [focusFilter, setFocusFilter] = useState<string>("all");

  const handleSearchQueryChange = useCallback((value: string) => {
    setSearchQuery(value);

    if (value.trim()) {
      setIndustryFilter("all");
      setBuildingFilter("all");
      setFocusFilter("all");
      setSelectedPulseFilter("all");
    }
  }, []);

  const [lastAction, setLastAction] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [pendingUpdates, setPendingUpdates] =
    useState<Record<string, boolean>>({});
  const [updateErrors, setUpdateErrors] =
    useState<Record<string, string | null>>({});

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const scopes = useMemo(() => buildScopes(items), [items]);

  const scopedItems = useMemo(() => {
    return filterByScope(items, selectedScopeId);
  }, [items, selectedScopeId]);

  const searchedItems = useMemo(() => {
    return filterBySearch(scopedItems, searchQuery);
  }, [scopedItems, searchQuery]);

  const pulseItems = useMemo(() => {
    return filterByPulse(searchedItems, selectedPulseFilter);
  }, [searchedItems, selectedPulseFilter]);

  const industryOptions = useMemo<FilterOption[]>(() => {
    const baseItems = filterByFocus(
      filterByBuilding(pulseItems, buildingFilter),
      focusFilter,
    );

    const counts = new Map<string, number>();

    baseItems.forEach((item) => {
      const key = item.industry || "Unknown";
      counts.set(key, (counts.get(key) || 0) + 1);
    });

    return [
      {
        value: "all",
        label: `All industries (${baseItems.length})`,
      },
      ...Array.from(counts.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([value, count]) => ({
          value,
          label: `${value} (${count})`,
        })),
    ];
  }, [pulseItems, buildingFilter, focusFilter]);

  const buildingOptions = useMemo<FilterOption[]>(() => {
    const baseItems = filterByFocus(
      filterByIndustry(pulseItems, industryFilter),
      focusFilter,
    );

    const counts = new Map<string, number>();

    baseItems.forEach((item) => {
      const building = item.building?.trim();
      if (!building) return;

      counts.set(building, (counts.get(building) || 0) + 1);
    });

    return [
      {
        value: "all",
        label: `All buildings (${baseItems.length})`,
      },
      ...Array.from(counts.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([value, count]) => ({
          value,
          label: `${value} (${count})`,
        })),
    ];
  }, [pulseItems, industryFilter, focusFilter]);

  const focusOptions = useMemo<FilterOption[]>(() => {
    const baseItems = filterByBuilding(
      filterByIndustry(pulseItems, industryFilter),
      buildingFilter,
    );

    const aiReady = baseItems.filter(
      (item) => !!item.aiReadinessHint,
    ).length;

    const highIcp = baseItems.filter((item) => {
      const icpFit = item.icpFit?.toLowerCase() || "";

      return icpFit === "high" || icpFit === "strong";
    }).length;

    const highPriority = baseItems.filter(
      (item) =>
        (item.fieldVisitPriority?.toLowerCase() || "") === "high",
    ).length;

    const followUpDue = baseItems.filter(
      (item) => item.status === "follow_up_due",
    ).length;

    return [
      {
        value: "all",
        label: `All focus (${baseItems.length})`,
      },
      {
        value: "ai_ready",
        label: `AI ready (${aiReady})`,
      },
      {
        value: "high_icp",
        label: `Top ICP (${highIcp})`,
      },
      {
        value: "high_priority",
        label: `High priority (${highPriority})`,
      },
      {
        value: "follow_up_due",
        label: `Follow-up due (${followUpDue})`,
      },
    ];
  }, [pulseItems, industryFilter, buildingFilter]);

  const visibleItems = useMemo(() => {
    const industryItems = filterByIndustry(
      pulseItems,
      industryFilter,
    );

    const buildingItems = filterByBuilding(
      industryItems,
      buildingFilter,
    );

    return filterByFocus(
      buildingItems,
      focusFilter,
    );
  }, [
    pulseItems,
    industryFilter,
    buildingFilter,
    focusFilter,
  ]);

  const stableItems = useMemo(
    () => visibleItems,
    [visibleItems],
  );

  const pulse = useMemo(() => {
    return buildMovementPulse(filterByScope(items, selectedScopeId));
  }, [items, selectedScopeId]);

  const loadPage = useCallback(async (mode: "refresh" | "more") => {
    if (mode === "more" && !nextCursorRef.current) return;

    try {
      if (mode === "refresh") {
        setLoading(true);
        setItems([]);
        setHasMore(false);
        nextCursorRef.current = undefined;
      } else {
        setLoadingMore(true);
      }

      setError("");

      const result = await fetchPage(
        mode === "more" ? nextCursorRef.current : undefined,
      );

      if (!result.ok) {
        setError(
  result.error
    ? resolveErrorMessage(result.error)
    : "Failed to load Sales Traction data",
);
        return;
      }

      const mappedItems = (result.data?.items || []).map(mapBackendItem);
      setItems((current) =>
        mode === "more" ? mergeItems(current, mappedItems) : mappedItems,
      );

      setHasMore(Boolean(result.data?.has_more && result.data?.next_cursor));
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
    if (!hasMore) return;
    if (loading || loadingMore) return;
    if (!nextCursorRef.current) return;

    const timer = window.setTimeout(() => {
      void loadPage("more");
    }, AUTO_LOAD_DELAY_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [hasMore, loading, loadingMore, loadPage]);

  const moveConversation = useCallback((input: MoveConversationInput): void => {
    const previousItems = itemsRef.current;
    const targetItem = previousItems.find((item) => item.id === input.id);
    const actionLabel = buildActionLabel(input.action);

    if (!targetItem) {
      setLastAction(`${actionLabel} failed. Account was not found.`);
      setUpdateErrors((current) => ({
        ...current,
        [input.id]: "Account was not found",
      }));
      return;
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const today = nowIso.slice(0, 10);

    const updates = buildMovementUpdates(
      targetItem,
      input.action,
      actionLabel,
      today,
    );

const movementEvent: MovementEventInput = {
  event_type: input.action,
  note: normalize(updates.movement_notes) || `${actionLabel} logged`,
  source: "sales_traction_runtime",
  created_at: nowIso,
  metadata: {
    company: normalize(targetItem.company) || "Unknown Company",
    company_key: buildCompanyKeyFallback(targetItem),
    previous_status: targetItem.status || "needs_movement",
  },
};

    setPendingUpdates((current) => ({
      ...current,
      [input.id]: true,
    }));

    setUpdateErrors((current) => ({
      ...current,
      [input.id]: null,
    }));

    setItems((current) =>
      current.map((item) =>
        item.id === input.id
          ? applyOptimisticMovement(item, input.action, actionLabel)
          : item,
      ),
    );

    setLastAction(`${actionLabel} saving...`);

    void (async () => {
      try {
        const result = await upsertMovement(
          targetItem,
          input,
          updates,
          movementEvent,
        );

        if (!result.ok) {
          throw new Error(
  resolveErrorMessage(result.error) || "Failed to save movement",
);
        }

        const updatedBackendItem =
  result.account ||
  result.updated ||
  result.data?.item ||
  result.data?.account;

        if (updatedBackendItem) {
          const mappedItem = mapBackendItem(updatedBackendItem);

          setItems((current) =>
            current.map((item) =>
              item.id === input.id ? mappedItem : item,
            ),
          );
        }

        setLastAction(`${actionLabel} saved.`);
      } catch (saveError) {
const message = normalize(
  saveError instanceof Error
    ? saveError.message
    : "Failed to save movement",
);

        setItems(previousItems);
        setUpdateErrors((current) => ({
          ...current,
          [input.id]: message,
        }));
        setLastAction(`${actionLabel} failed. Changes were rolled back.`);
      } finally {
        setPendingUpdates((current) => ({
          ...current,
          [input.id]: false,
        }));
      }
    })();
  }, []);

  return {
    data: {
      items: stableItems,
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

    searchQuery,
    setSearchQuery: handleSearchQueryChange,

    industryFilter,
    setIndustryFilter,

    buildingFilter,
    setBuildingFilter,

    focusFilter,
    setFocusFilter,

    industryOptions,
    buildingOptions,
    focusOptions,

    moveConversation,
    pendingUpdates,
    updateErrors,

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