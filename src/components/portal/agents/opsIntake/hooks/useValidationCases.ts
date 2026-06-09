"use client";

import {
  useCallback,
  useMemo,
  useState,
} from "react";

import { createValidationCasesAdapter } from "@/lib/controlTower/adapters/validationCasesAdapter";

import type {
  ValidationCase,
  ValidationCaseListResponse,
  ValidationCaseUpdate,
  ValidationCursor,
  ValidationGenerationDomain,
  ValidationGenerationResponse,
} from "@/lib/controlTower/types";

const DEFAULT_LIMIT = 50;

type UseValidationCasesInput = {
  tenantId: string;
  limit?: number;
};

type UseValidationCasesResult = {
  items: ValidationCase[];
  count: number;
  nextCursor: ValidationCursor | null;
  loading: boolean;
  saving: boolean;
  generating: boolean;
  error: string;
  generationResult: ValidationGenerationResponse | null;
  refresh: () => Promise<void>;
  loadNextPage: () => Promise<void>;
  updateCase: (
    caseId: string,
    updates: ValidationCaseUpdate,
  ) => Promise<void>;
  generateMissingCases: (
    domain?: ValidationGenerationDomain,
    plant?: string,
  ) => Promise<void>;
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : String(error || "Unexpected error");
}

export function useValidationCases({
  tenantId,
  limit = DEFAULT_LIMIT,
}: UseValidationCasesInput): UseValidationCasesResult {
  const [items, setItems] = useState<ValidationCase[]>([]);
  const [count, setCount] = useState(0);
  const [nextCursor, setNextCursor] =
    useState<ValidationCursor | null>(null);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [generationResult, setGenerationResult] =
    useState<ValidationGenerationResponse | null>(null);

  const adapter = useMemo(() => {
    return createValidationCasesAdapter(tenantId);
  }, [tenantId]);

  const applyListResponse = useCallback(
    (
      response: ValidationCaseListResponse,
      mode: "replace" | "append",
    ) => {
      setItems((current) =>
        mode === "append"
          ? [...current, ...response.items]
          : response.items,
      );

      setCount(response.count);
      setNextCursor(response.next_cursor ?? null);
    },
    [],
  );

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await adapter.listCases(limit);
      applyListResponse(response, "replace");
    } catch (caught: unknown) {
      setError(getErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, [adapter, applyListResponse, limit]);

  const loadNextPage = useCallback(async () => {
    if (!nextCursor || loading) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response =
        await adapter.listCases(limit, nextCursor);

      applyListResponse(response, "append");
    } catch (caught: unknown) {
      setError(getErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, [
    adapter,
    applyListResponse,
    limit,
    loading,
    nextCursor,
  ]);

  const updateCase = useCallback(
    async (
      caseId: string,
      updates: ValidationCaseUpdate,
    ) => {
      setSaving(true);
      setError("");

      try {
        await adapter.updateCase(caseId, updates);

        setItems((current) =>
          current.map((item) =>
            item.case_id === caseId
              ? {
                  ...item,
                  ...updates,
                }
              : item,
          ),
        );
      } catch (caught: unknown) {
        setError(getErrorMessage(caught));
        throw caught;
      } finally {
        setSaving(false);
      }
    },
    [adapter],
  );

  const generateMissingCases = useCallback(
    async (
      domain: ValidationGenerationDomain = "all",
      plant?: string,
    ) => {
      setGenerating(true);
      setError("");

      try {
        const response =
          await adapter.generateMissingCases(domain, plant);

        setGenerationResult(response);

        const refreshed =
          await adapter.listCases(limit);

        applyListResponse(refreshed, "replace");
      } catch (caught: unknown) {
        setError(getErrorMessage(caught));
        throw caught;
      } finally {
        setGenerating(false);
      }
    },
    [adapter, applyListResponse, limit],
  );

  return {
    items,
    count,
    nextCursor,
    loading,
    saving,
    generating,
    error,
    generationResult,
    refresh,
    loadNextPage,
    updateCase,
    generateMissingCases,
  };
}