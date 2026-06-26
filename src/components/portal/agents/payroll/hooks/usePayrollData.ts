import { useCallback, useEffect, useMemo, useState } from "react";

import {
  createPayrollCycle,
  exportPayrollExcel,
  generatePayrollPreview,
  generatePayrollSnapshot,
  getPayrollValidationSummary,
  listPayrollCycles,
  listPayrollExportHistory,
  listPayrollPreviewRows,
  listPayrollValidationIssues,
  runPayrollValidation,
} from "@/lib/payroll/payrollCruClient";

import type {
  PayrollCycle,
  PayrollCycleId,
  PayrollExportRecord,
  PayrollPayTypeFilter,
  PayrollPreviewRow,
  PayrollStatusFilter,
  PayrollValidationIssue,
  PayrollValidationSummary,
  PayrollWorkerId,
} from "@/lib/payroll/types";

export type UsePayrollDataInput = {
  tenantId?: string;
  onRerun?: () => void;
};

export type UsePayrollDataResult = {
  tenantId?: string;

  cycles: PayrollCycle[];
  selectedCycleId: PayrollCycleId | null;
  selectedCycle: PayrollCycle | null;

  validationSummary: PayrollValidationSummary | null;
  validationItems: PayrollValidationIssue[];

  previewItems: PayrollPreviewRow[];
  filteredPreviewItems: PayrollPreviewRow[];

  exportItems: PayrollExportRecord[];

  selectedWorkerId: PayrollWorkerId | null;
  selectedWorkerPreview: PayrollPreviewRow | null;
  drawerOpen: boolean;

  statusFilter: PayrollStatusFilter;
  payTypeFilter: PayrollPayTypeFilter;
  searchQuery: string;

  loading: boolean;
  loadingCycles: boolean;
  loadingValidation: boolean;
  loadingPreview: boolean;
  loadingExports: boolean;
  exporting: boolean;

  error: string | null;

  refresh: () => Promise<void>;
  selectCycle: (cycleId: PayrollCycleId) => void;
  createCycle: (input: { startDate: string; endDate: string }) => Promise<void>;
  generateSnapshot: () => Promise<void>;
  validate: () => Promise<void>;
  generatePreview: (mode: "draft" | "strict") => Promise<void>;
  exportExcel: () => Promise<void>;
  openWorkerDrawer: (workerId: PayrollWorkerId) => void;
  closeWorkerDrawer: () => void;
  setStatusFilter: (filter: PayrollStatusFilter) => void;
  setPayTypeFilter: (filter: PayrollPayTypeFilter) => void;
  setSearchQuery: (query: string) => void;
};

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === "string") {
    return error;
  }

  return "Unable to load payroll data";
}

function downloadPayrollFile(input: {
  filename: string;
  mimeType: string;
  fileBase64: string;
}): void {
  const binary = atob(input.fileBase64);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  const blob = new Blob([bytes], { type: input.mimeType });
  const url = URL.createObjectURL(blob);

  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = input.filename;
  anchor.style.display = "none";

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  URL.revokeObjectURL(url);
}

function matchesSearch(row: PayrollPreviewRow, searchQuery: string): boolean {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  if (!normalizedQuery) {
    return true;
  }

  const searchableText = [
    row.workerName,
    row.workerId,
    row.payrollPackage,
    row.payType,
    row.status,
    ...row.warnings,
  ]
    .join(" ")
    .toLowerCase();

  return searchableText.includes(normalizedQuery);
}

export function usePayrollData(
  input: UsePayrollDataInput,
): UsePayrollDataResult {
  const { tenantId, onRerun } = input;

  const [cycles, setCycles] = useState<PayrollCycle[]>([]);
  const [selectedCycleId, setSelectedCycleId] =
    useState<PayrollCycleId | null>(null);

  const [validationSummary, setValidationSummary] =
    useState<PayrollValidationSummary | null>(null);
  const [validationItems, setValidationItems] = useState<
    PayrollValidationIssue[]
  >([]);

  const [previewItems, setPreviewItems] = useState<PayrollPreviewRow[]>([]);
  const [exportItems, setExportItems] = useState<PayrollExportRecord[]>([]);

  const [selectedWorkerId, setSelectedWorkerId] =
    useState<PayrollWorkerId | null>(null);

  const [statusFilter, setStatusFilter] =
    useState<PayrollStatusFilter>("ALL");
  const [payTypeFilter, setPayTypeFilter] =
    useState<PayrollPayTypeFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const [loadingCycles, setLoadingCycles] = useState(false);
  const [loadingValidation, setLoadingValidation] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [loadingExports, setLoadingExports] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const selectedCycle = useMemo(() => {
    return (
      cycles.find((cycle) => cycle.payrollCycleId === selectedCycleId) ?? null
    );
  }, [cycles, selectedCycleId]);

  const filteredPreviewItems = useMemo(() => {
    return previewItems.filter((row) => {
      const statusMatches =
        statusFilter === "ALL" || row.status === statusFilter;
      const payTypeMatches =
        payTypeFilter === "ALL" || row.payType === payTypeFilter;
      const searchMatches = matchesSearch(row, searchQuery);

      return statusMatches && payTypeMatches && searchMatches;
    });
  }, [payTypeFilter, previewItems, searchQuery, statusFilter]);

  const selectedWorkerPreview = useMemo(() => {
    if (!selectedWorkerId) {
      return null;
    }

    return (
      previewItems.find((row) => row.workerId === selectedWorkerId) ?? null
    );
  }, [previewItems, selectedWorkerId]);

  const drawerOpen = Boolean(selectedWorkerId);
  const loading =
    loadingCycles ||
    loadingValidation ||
    loadingPreview ||
    loadingExports ||
    exporting;

  const loadCycleList = useCallback(async (): Promise<PayrollCycleId | null> => {
    setLoadingCycles(true);

    try {
      const nextCycles = await listPayrollCycles();

      setCycles(nextCycles);

      let nextSelectedCycleId: PayrollCycleId | null = null;

      setSelectedCycleId((currentCycleId) => {
        if (
          currentCycleId &&
          nextCycles.some((cycle) => cycle.payrollCycleId === currentCycleId)
        ) {
          nextSelectedCycleId = currentCycleId;
          return currentCycleId;
        }

        nextSelectedCycleId = nextCycles[0]?.payrollCycleId ?? null;
        return nextSelectedCycleId;
      });

      return nextSelectedCycleId;
    } catch (caughtError) {
      setError(getErrorMessage(caughtError));
      return null;
    } finally {
      setLoadingCycles(false);
    }
  }, []);

  const loadCycleDetails = useCallback(async (cycleId: PayrollCycleId) => {
    setLoadingValidation(true);
    setLoadingPreview(true);
    setLoadingExports(true);

    try {
      const [nextValidationSummary, nextValidationItems, nextPreviewItems, nextExportItems] =
        await Promise.all([
          getPayrollValidationSummary(cycleId),
          listPayrollValidationIssues(cycleId),
          listPayrollPreviewRows(cycleId),
          listPayrollExportHistory(cycleId),
        ]);

      setValidationSummary(nextValidationSummary);
      setValidationItems(nextValidationItems);
      setPreviewItems(nextPreviewItems);
      setExportItems(nextExportItems);
    } catch (caughtError) {
      setError(getErrorMessage(caughtError));
    } finally {
      setLoadingValidation(false);
      setLoadingPreview(false);
      setLoadingExports(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    setError(null);

    const refreshedCycleId = await loadCycleList();

    if (refreshedCycleId) {
      await loadCycleDetails(refreshedCycleId);
    }

    onRerun?.();
  }, [loadCycleDetails, loadCycleList, onRerun]);

  const createCycle = useCallback(
    async (cycleInput: { startDate: string; endDate: string }) => {
      setError(null);
      setLoadingCycles(true);

      try {
        const createdCycles = await createPayrollCycle(cycleInput);
        const nextCycles = await listPayrollCycles();

        setCycles(nextCycles);

        const createdCycle =
          createdCycles[0] ??
          nextCycles.find(
            (cycle) =>
              cycle.startDate === cycleInput.startDate &&
              cycle.endDate === cycleInput.endDate,
          ) ??
          null;

        setSelectedCycleId(createdCycle?.payrollCycleId ?? null);
      } catch (caughtError) {
        setError(getErrorMessage(caughtError));
      } finally {
        setLoadingCycles(false);
      }
    },
    [],
  );

  const generateSnapshot = useCallback(async () => {
    if (!selectedCycleId) {
      return;
    }

    setError(null);
    setLoadingPreview(true);

    try {
      await generatePayrollSnapshot(selectedCycleId);
      await loadCycleDetails(selectedCycleId);
    } catch (caughtError) {
      setError(getErrorMessage(caughtError));
    } finally {
      setLoadingPreview(false);
    }
  }, [loadCycleDetails, selectedCycleId]);

  const validate = useCallback(async () => {
    if (!selectedCycleId) {
      return;
    }

    setError(null);
    setLoadingValidation(true);

    try {
      await runPayrollValidation(selectedCycleId);

      const [nextValidationSummary, nextValidationItems] = await Promise.all([
        getPayrollValidationSummary(selectedCycleId),
        listPayrollValidationIssues(selectedCycleId),
      ]);

      setValidationSummary(nextValidationSummary);
      setValidationItems(nextValidationItems);
    } catch (caughtError) {
      setError(getErrorMessage(caughtError));
    } finally {
      setLoadingValidation(false);
    }
  }, [selectedCycleId]);

  const handleGeneratePreview = useCallback(
    async (mode: "draft" | "strict") => {
      if (!selectedCycleId) {
        return;
      }

      setError(null);
      setLoadingPreview(true);

      try {
        await generatePayrollPreview({
          payrollCycleId: selectedCycleId,
          mode,
        });

        const nextPreviewItems = await listPayrollPreviewRows(selectedCycleId);
        setPreviewItems(nextPreviewItems);
      } catch (caughtError) {
        setError(getErrorMessage(caughtError));
      } finally {
        setLoadingPreview(false);
      }
    },
    [selectedCycleId],
  );

  const exportExcel = useCallback(async () => {
    if (!selectedCycleId) {
      return;
    }

    setError(null);
    setExporting(true);

    try {
      const file = await exportPayrollExcel(selectedCycleId);

      if (!file) {
        throw new Error("Payroll export file is not available");
      }

      downloadPayrollFile(file);

      const nextExportItems = await listPayrollExportHistory(selectedCycleId);
      setExportItems(nextExportItems);
    } catch (caughtError) {
      setError(getErrorMessage(caughtError));
    } finally {
      setExporting(false);
    }
  }, [selectedCycleId]);

  const openWorkerDrawer = useCallback((workerId: PayrollWorkerId) => {
    setSelectedWorkerId(workerId);
  }, []);

  const closeWorkerDrawer = useCallback(() => {
    setSelectedWorkerId(null);
  }, []);

  const selectCycle = useCallback((cycleId: PayrollCycleId) => {
    setSelectedCycleId(cycleId);
  }, []);

  useEffect(() => {
    void loadCycleList();
  }, [loadCycleList]);

  useEffect(() => {
    if (!selectedCycleId) {
      setValidationSummary(null);
      setValidationItems([]);
      setPreviewItems([]);
      setExportItems([]);
      setSelectedWorkerId(null);
      return;
    }

    void loadCycleDetails(selectedCycleId);
  }, [loadCycleDetails, selectedCycleId]);

  return {
    tenantId,

    cycles,
    selectedCycleId,
    selectedCycle,

    validationSummary,
    validationItems,

    previewItems,
    filteredPreviewItems,

    exportItems,

    selectedWorkerId,
    selectedWorkerPreview,
    drawerOpen,

    statusFilter,
    payTypeFilter,
    searchQuery,

    loading,
    loadingCycles,
    loadingValidation,
    loadingPreview,
    loadingExports,
    exporting,

    error,

    refresh,
    selectCycle,
    createCycle,
    generateSnapshot,
    validate,
    generatePreview: handleGeneratePreview,
    exportExcel,
    openWorkerDrawer,
    closeWorkerDrawer,
    setStatusFilter,
    setPayTypeFilter,
    setSearchQuery,
  };
}