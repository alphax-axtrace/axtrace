"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { useI18n } from "@/i18n/LanguageProvider";

import {
  AxQueueInbox,
  AxQueueSidebar,
  useAxQueue,
} from "@/components/shared/ui/axQueue";

import type { AxQueueFilter } from "@/components/shared/ui/axQueue";

import { createValidationCasesAdapter } from "@/lib/controlTower/adapters/validationCasesAdapter";

import type {
  ValidationCase,
  ValidationCursor,
  ValidationSeverity,
  ValidationStatus,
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

function filterCasesByStat(
  items: ValidationCase[],
  statKey?: string,
): ValidationCase[] {
  if (!statKey || statKey === "all") {
    return items;
  }

  if (statKey === "open" || statKey === "in_review" || statKey === "resolved") {
    return items.filter((item) => item.status === statKey);
  }

  if (statKey === "closed") {
    return items.filter((item) => item.status === "closed");
  }

  if (
    statKey === "critical" ||
    statKey === "high" ||
    statKey === "medium" ||
    statKey === "low"
  ) {
    const severity: ValidationSeverity = statKey;

    return items.filter((item) => item.severity === severity);
  }

  return items;
}

export function ValidationCaseQueueSection({ tenantId }: Props) {
  const { t } = useI18n();
  const { state, dispatch } = useAxQueue();

  const [items, setItems] = useState<ValidationCase[]>([]);
  const [nextCursor, setNextCursor] = useState<ValidationCursor | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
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

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const selectedStatKey = state.selection?.statKey;

  const stats = useMemo(() => toAxQueueStats(items, t), [items, t]);

  const visibleItems = useMemo(
    () => filterCasesByStat(items, selectedStatKey),
    [items, selectedStatKey],
  );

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

  const filters = useMemo<AxQueueFilter[]>(
    () => [
      {
        key: "domain",
        label: "controlTower.validationQueue.fields.domain",
        value: "all",
      },
      {
        key: "status",
        label: "controlTower.validationQueue.fields.status",
        value: "all",
      },
      {
        key: "plant",
        label: "controlTower.validationQueue.fields.plant",
        value: "all",
      },
    ],
    [],
  );

  return (
    <section className="grid min-h-[520px] overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-sm xl:grid-cols-[260px_minmax(0,1fr)]">
      <AxQueueSidebar
        titleKey="controlTower.validationQueue.title"
        t={t}
        stats={stats}
        filters={filters}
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
              Selected Case: {selectedCase?.case_id ?? "-"} · Domain:{" "}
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
