"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { useI18n } from "@/i18n/LanguageProvider";

import {
  AxQueueInbox,
  AxQueueSidebar,
  useAxQueue,
} from "@/components/shared/ui/axQueue";

import type { AxQueueFilterGroup } from "@/components/shared/ui/axQueue";

import { createValidationCasesAdapter } from "@/lib/controlTower/adapters/validationCasesAdapter";

import type {
  ValidationCase,
  ValidationCursor,
} from "@/lib/controlTower/types";

import {
  toAxQueueInboxItems,
  toAxQueueStats,
} from "../../adapters/validationCaseAxQueueAdapter";
import { ValidationCasePerformanceInlineEditor } from "./ValidationCasePerformanceInlineEditor";
import type { PerformanceApplyScope } from "../../utils/validationCasePerformance";

type Props = {
  tenantId: string;
};

const PAGE_LIMIT = 50;

function readErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "validation_queue_load_failed";
}

function countCases(
  items: ValidationCase[],
  predicate: (item: ValidationCase) => boolean,
): number {
  return items.filter(predicate).length;
}

function uniqueSorted(values: string[]): string[] {
  return [...new Set(values.filter((value) => value.trim().length > 0))].sort();
}

function buildValidationFilterGroups(
  items: ValidationCase[],
): AxQueueFilterGroup[] {
  const plants = uniqueSorted(items.map((item) => item.plant));
  const domains = uniqueSorted(items.map((item) => item.domain));
  const statuses = uniqueSorted(items.map((item) => item.status));
  const severities = uniqueSorted(items.map((item) => item.severity));
  const issueTypes = uniqueSorted(items.map((item) => item.issue_type));

  return [
    {
      key: "plant",
      label: "controlTower.validationQueue.fields.plant",
      options: plants.map((value) => ({
        key: value,
        label: value,
        value,
        count: countCases(items, (item) => item.plant === value),
      })),
    },
    {
      key: "domain",
      label: "controlTower.validationQueue.fields.domain",
      options: domains.map((value) => ({
        key: value,
        label: `controlTower.validationQueue.domain.${value}`,
        value,
        count: countCases(items, (item) => item.domain === value),
      })),
    },
    {
      key: "status",
      label: "controlTower.validationQueue.fields.status",
      options: statuses.map((value) => ({
        key: value,
        label: `controlTower.validationQueue.status.${value}`,
        value,
        count: countCases(items, (item) => item.status === value),
      })),
    },
    {
      key: "severity",
      label: "controlTower.validationQueue.fields.severity",
      options: severities.map((value) => ({
        key: value,
        label: `controlTower.validationQueue.severity.${value}`,
        value,
        count: countCases(items, (item) => item.severity === value),
      })),
    },
    {
      key: "issue_type",
      label: "controlTower.validationQueue.fields.issueType",
      options: issueTypes.map((value) => ({
        key: value,
        label: `controlTower.validationQueue.issueType.${value}`,
        value,
        count: countCases(items, (item) => item.issue_type === value),
      })),
    },
  ];
}

function filterCasesByQueueFilters(
  items: ValidationCase[],
  filters: { key: string; values: string[] }[],
): ValidationCase[] {
  if (!filters.length) {
    return items;
  }

  return items.filter((item) =>
    filters.every((filter) => {
      if (!filter.values.length) {
        return true;
      }

      if (filter.key === "plant") {
        return filter.values.includes(item.plant);
      }

      if (filter.key === "domain") {
        return filter.values.includes(item.domain);
      }

      if (filter.key === "status") {
        return filter.values.includes(item.status);
      }

      if (filter.key === "severity") {
        return filter.values.includes(item.severity);
      }

      if (filter.key === "issue_type") {
        return filter.values.includes(item.issue_type);
      }

      return true;
    }),
  );
}

export function ValidationCaseQueueSection({ tenantId }: Props) {
  const { t } = useI18n();
  const { state, dispatch } = useAxQueue();

  const [items, setItems] = useState<ValidationCase[]>([]);
  const [nextCursor, setNextCursor] = useState<ValidationCursor | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);

  const adapter = useMemo(
    () => createValidationCasesAdapter(tenantId),
    [tenantId],
  );

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await adapter.listCases(PAGE_LIMIT);

      setItems(response.items);
      setNextCursor(response.next_cursor ?? null);
    } catch (caught: unknown) {
      setError(readErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, [adapter]);

  const loadNextPage = useCallback(async () => {
    if (!nextCursor || loading) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await adapter.listCases(PAGE_LIMIT, nextCursor);

      setItems((current) => [...current, ...response.items]);
      setNextCursor(response.next_cursor ?? null);
    } catch (caught: unknown) {
      setError(readErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, [adapter, loading, nextCursor]);

  const generatePerformanceCases = useCallback(async () => {
    setGenerating(true);
    setError("");

    try {
      await adapter.generateMissingCases("performance");
      await refresh();
    } catch (caught: unknown) {
      setError(readErrorMessage(caught));
    } finally {
      setGenerating(false);
    }
  }, [adapter, refresh]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const stats = useMemo(() => toAxQueueStats(items, t), [items, t]);

  const filterGroups = useMemo(
    () => buildValidationFilterGroups(items),
    [items],
  );

  const visibleItems = useMemo(() => {
    const filterResults = filterCasesByQueueFilters(items, state.filters);
    const selectedStatKey = state.selection?.statKey;

    if (!selectedStatKey || selectedStatKey === "all") {
      return filterResults;
    }

    if (selectedStatKey === "open") {
      return filterResults.filter((item) => item.status === "open");
    }

    if (selectedStatKey === "in_review") {
      return filterResults.filter((item) => item.status === "in_review");
    }

    if (selectedStatKey === "resolved") {
      return filterResults.filter((item) => item.status === "resolved");
    }

    if (selectedStatKey === "closed") {
      return filterResults.filter((item) => item.status === "closed");
    }

    return filterResults;
  }, [items, state.filters, state.selection?.statKey]);

  const inboxItems = useMemo(
    () => toAxQueueInboxItems(visibleItems, t),
    [visibleItems, t],
  );

  const selectedCase = useMemo(() => {
    const selectedItemId = state.selection?.itemId;

    if (!selectedItemId) {
      return null;
    }

    return items.find((item) => item.case_id === selectedItemId) ?? null;
  }, [items, state.selection?.itemId]);

  const applyPerformanceFix = useCallback(
    async (
      relatedCases: ValidationCase[],
      standardUph: number,
      scope: PerformanceApplyScope,
    ) => {
      setSaving(true);
      setError("");

      try {
        await Promise.all(
          relatedCases.map((item) =>
            adapter.updateCase(item.case_id, {
              correction_payload: {
                ...item.correction_payload,
                standard_output_per_hour: standardUph,
                apply_scope: scope,
              },
              status: "resolved",
              resolution_summary:
                scope === "group"
                  ? t(
                      "controlTower.validationQueue.performance.resolutionGroup",
                    )
                  : t("controlTower.validationQueue.performance.resolutionMo"),
            }),
          ),
        );

        await refresh();
      } catch (caught: unknown) {
        setError(readErrorMessage(caught));
      } finally {
        setSaving(false);
      }
    },
    [adapter, refresh, t],
  );

  useEffect(() => {
    dispatch({
      type: "SET_INBOX_ITEMS",
      items: inboxItems,
    });
  }, [dispatch, inboxItems]);

  return (
    <section className="grid min-h-[520px] overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-sm xl:grid-cols-[260px_minmax(0,1fr)]">
      <AxQueueSidebar
        titleKey="controlTower.validationQueue.title"
        t={t}
        stats={stats}
        filterGroups={filterGroups}
      />

      <div className="min-w-0">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              {t("controlTower.validationQueue.title")}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {t("controlTower.validationQueue.subtitle")}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={generating}
              onClick={() => {
                void generatePerformanceCases();
              }}
              className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {generating
                ? t("controlTower.validationQueue.actions.generating")
                : t(
                    "controlTower.validationQueue.actions.generatePerformanceCases",
                  )}
            </button>

            <button
              type="button"
              onClick={() => {
                void refresh();
              }}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              {t("controlTower.validationQueue.actions.refresh")}
            </button>
          </div>
        </div>

        {loading && items.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">
            {t("controlTower.validationQueue.queue.loading")}
          </div>
        ) : null}

        {error ? (
          <div className="p-6 text-sm text-red-600">
            {t("controlTower.validationQueue.queue.error")}
          </div>
        ) : null}

        {!loading && !error ? (
          <>
            <AxQueueInbox
              t={t}
              renderExpandedItem={(item) => {
                const expandedCase =
                  items.find((caseItem) => caseItem.case_id === item.id) ??
                  null;

                if (expandedCase?.domain !== "performance") {
                  return null;
                }

                return (
                  <ValidationCasePerformanceInlineEditor
                    cases={items}
                    selectedCase={expandedCase}
                    saving={saving}
                    t={t}
                    onApply={applyPerformanceFix}
                  />
                );
              }}
            />

            <div className="border-t border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800">
              {t("controlTower.validationQueue.fields.selectedCase")}:{" "}
              {selectedCase?.case_id ?? "-"} ·{" "}
              {t("controlTower.validationQueue.fields.domain")}:{" "}
              {selectedCase?.domain ?? "-"}
            </div>
          </>
        ) : null}

        {nextCursor ? (
          <div className="border-t border-slate-200 p-4">
            <button
              type="button"
              onClick={() => {
                void loadNextPage();
              }}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              {t("controlTower.validationQueue.actions.loadMore")}
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
