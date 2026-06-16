"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { uploadDocuments } from "@/lib/cruDocuments/uploadDocuments";

import {
  createApInvoice,
  getApInvoice,
  listApInvoices,
  listApprovalEvents,
  transitionApInvoice,
  updateApInvoice,
  updateApInvoiceDocuments,
} from "@/lib/finance/financeCruClient";

import type {
  ApInvoiceCompact,
  ApInvoiceCreateInput,
  ApInvoiceDetail,
  FinanceAction,
  FinanceApprovalEvent,
} from "@/lib/finance/types";

import {
  sortFinanceInvoices,
  type FinanceSortMode,
} from "../utils/financeSort";

export type FinanceFilterValue = "all" | string;

type UseFinanceDataResult = {
  createOpen: boolean;
  setCreateOpen: (value: boolean) => void;
  invoices: ApInvoiceCompact[];
  visibleInvoices: ApInvoiceCompact[];

  selectedInvoiceId: string | null;
  selectedInvoice: ApInvoiceDetail | null;

  approvalEvents: FinanceApprovalEvent[];

  searchQuery: string;
  setSearchQuery: (value: string) => void;

  statusFilter: FinanceFilterValue;
  setStatusFilter: (value: FinanceFilterValue) => void;

  stageFilter: FinanceFilterValue;
  setStageFilter: (value: FinanceFilterValue) => void;

  currencyFilter: FinanceFilterValue;
  setCurrencyFilter: (value: FinanceFilterValue) => void;

  entityFilter: FinanceFilterValue;
  setEntityFilter: (value: FinanceFilterValue) => void;

  departmentFilter: FinanceFilterValue;
  setDepartmentFilter: (value: FinanceFilterValue) => void;

  sortMode: FinanceSortMode;
  setSortMode: (value: FinanceSortMode) => void;

  loading: boolean;
  detailLoading: boolean;
  timelineLoading: boolean;
  saving: boolean;

  error: string;
  detailError: string;
  timelineError: string;

  refresh: () => void;
  selectInvoice: (invoiceId: string) => void;

  createInvoice: (input: ApInvoiceCreateInput, files: File[]) => Promise<void>;

  saveInvoice: (
    input: ApInvoiceCreateInput & {
      invoice_id?: string;
    },
    files: File[],
  ) => Promise<void>;

  runTransition: (
    invoiceId: string,
    action: FinanceAction,
    reason?: string,
    comment?: string,
  ) => void;
};

const PAGE_LIMIT = 25;

function normalize(value?: string | number | null): string {
  return String(value ?? "").trim();
}

function normalizeLower(value?: string | number | null): string {
  return normalize(value).toLowerCase();
}

function resolveErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === "string") {
    return error;
  }

  return "FINANCE_REQUEST_FAILED";
}

function matchesSearch(
  invoice: ApInvoiceCompact,
  searchQuery: string,
): boolean {
  const query = normalizeLower(searchQuery);

  if (!query) {
    return true;
  }

  const searchable = [
    invoice.invoice_ref,
    invoice.invoice_id,
    invoice.vendor_name,
    invoice.payee,
    invoice.invoice_number,
    invoice.status,
    invoice.current_stage,
    invoice.department,
    invoice.entity,
    invoice.currency,
    invoice.account_code,
    invoice.account_category,
  ]
    .map((value) => normalizeLower(value))
    .join(" ");

  return searchable.includes(query);
}

export function useFinanceData(): UseFinanceDataResult {
  const mountedRef = useRef(false);

  const [invoices, setInvoices] = useState<ApInvoiceCompact[]>([]);

  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(
    null,
  );

  const [selectedInvoice, setSelectedInvoice] =
    useState<ApInvoiceDetail | null>(null);

  const [approvalEvents, setApprovalEvents] = useState<FinanceApprovalEvent[]>(
    [],
  );

  const [createOpen, setCreateOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");

  const [statusFilter, setStatusFilter] = useState<FinanceFilterValue>("all");

  const [stageFilter, setStageFilter] = useState<FinanceFilterValue>("all");

  const [currencyFilter, setCurrencyFilter] =
    useState<FinanceFilterValue>("all");

  const [entityFilter, setEntityFilter] = useState<FinanceFilterValue>("all");

  const [departmentFilter, setDepartmentFilter] =
    useState<FinanceFilterValue>("all");

  const [sortMode, setSortMode] = useState<FinanceSortMode>("newest");

  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [detailError, setDetailError] = useState("");
  const [timelineError, setTimelineError] = useState("");

  const visibleInvoices = useMemo(() => {
    const filteredInvoices = invoices.filter((invoice) => {
      if (statusFilter !== "all" && invoice.status !== statusFilter) {
        return false;
      }

      if (stageFilter !== "all" && invoice.current_stage !== stageFilter) {
        return false;
      }

      if (currencyFilter !== "all" && invoice.currency !== currencyFilter) {
        return false;
      }

      if (entityFilter !== "all" && invoice.entity !== entityFilter) {
        return false;
      }

      if (
        departmentFilter !== "all" &&
        invoice.department !== departmentFilter
      ) {
        return false;
      }

      return matchesSearch(invoice, searchQuery);

      return matchesSearch(invoice, searchQuery);
    });

    return sortFinanceInvoices(filteredInvoices, sortMode);
  }, [
    invoices,
    searchQuery,
    statusFilter,
    stageFilter,
    currencyFilter,
    entityFilter,
    departmentFilter,
    sortMode,
  ]);

  const loadApprovalEvents = useCallback(
    async (invoiceId: string): Promise<void> => {
      setTimelineLoading(true);
      setTimelineError("");

      try {
        const result = await listApprovalEvents({
          invoiceId,
          limit: 50,
        });

        setApprovalEvents(result.items);
      } catch (loadError) {
        setApprovalEvents([]);
        setTimelineError(resolveErrorMessage(loadError));
      } finally {
        setTimelineLoading(false);
      }
    },
    [],
  );

  const selectInvoice = useCallback(
    (invoiceId: string): void => {
      setSelectedInvoiceId(invoiceId);
      setDetailLoading(true);
      setDetailError("");
      setApprovalEvents([]);

      void (async () => {
        try {
          const result = await getApInvoice({
            invoiceId,
          });

          setSelectedInvoice(result.item);

          await loadApprovalEvents(invoiceId);
        } catch (loadError) {
          setSelectedInvoice(null);
          setDetailError(resolveErrorMessage(loadError));
        } finally {
          setDetailLoading(false);
        }
      })();
    },
    [loadApprovalEvents],
  );

  const loadInvoices = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError("");

    try {
      const result = await listApInvoices({
        limit: PAGE_LIMIT,
      });

      const incoming = sortFinanceInvoices(result.items, sortMode);

      setInvoices(incoming);

      const nextSelectedInvoiceId =
        selectedInvoiceId &&
        incoming.some((item) => item.invoice_id === selectedInvoiceId)
          ? selectedInvoiceId
          : (incoming[0]?.invoice_id ?? null);

      setSelectedInvoiceId(nextSelectedInvoiceId);

      if (nextSelectedInvoiceId) {
        selectInvoice(nextSelectedInvoiceId);
      } else {
        setSelectedInvoice(null);
        setApprovalEvents([]);
      }
    } catch (loadError) {
      setInvoices([]);
      setSelectedInvoiceId(null);
      setSelectedInvoice(null);
      setApprovalEvents([]);
      setError(resolveErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [selectedInvoiceId, selectInvoice, sortMode]);

  const createInvoice = useCallback(
    async (input: ApInvoiceCreateInput, files: File[] = []): Promise<void> => {
      setSaving(true);
      setDetailError("");
      setError("");

      try {
        const created = await createApInvoice(input);

        const invoiceId = created.item.invoice_id;

        if (!invoiceId) {
          throw new Error("FINANCE_CREATE_MISSING_INVOICE_ID");
        }

        if (files.length > 0) {
          const uploadResult = await uploadDocuments({
            targetAgent: "finance",
            targetEntity: "ap_invoice",
            targetEntityId: invoiceId,
            files,
          });

          await updateApInvoiceDocuments({
            invoiceId,
            documents: uploadResult.documents,
          });
        }

        await loadInvoices();
        selectInvoice(invoiceId);
      } catch (saveError) {
        const message = resolveErrorMessage(saveError);

        setError(message);
        setDetailError(message);

        throw saveError;
      } finally {
        setSaving(false);
      }
    },
    [loadInvoices, selectInvoice],
  );

  const saveInvoice = useCallback(
    async (
      input: ApInvoiceCreateInput & {
        invoice_id?: string;
      },
      files: File[] = [],
    ): Promise<void> => {
      if (!input.invoice_id) {
        await createInvoice(input, files);
        return;
      }

      setSaving(true);
      setDetailError("");
      setError("");

      try {
        const invoiceId = input.invoice_id;

        const { invoice_id: _invoiceId, ...updates } = input;

        await updateApInvoice({
          invoiceId,
          updates,
        });

        if (files.length > 0) {
          const uploadResult = await uploadDocuments({
            targetAgent: "finance",
            targetEntity: "ap_invoice",
            targetEntityId: invoiceId,
            files,
          });

          const existingDocuments = selectedInvoice?.documents ?? [];

          await updateApInvoiceDocuments({
            invoiceId,
            documents: [...existingDocuments, ...uploadResult.documents],
          });
        }

        await loadInvoices();
        selectInvoice(invoiceId);
      } catch (saveError) {
        const message = resolveErrorMessage(saveError);

        setError(message);
        setDetailError(message);

        throw saveError;
      } finally {
        setSaving(false);
      }
    },
    [createInvoice, loadInvoices, selectInvoice, selectedInvoice],
  );

  const runTransition = useCallback(
    (
      invoiceId: string,
      action: FinanceAction,
      reason?: string,
      comment?: string,
    ): void => {
      setSaving(true);
      setDetailError("");

      void (async () => {
        try {
          const result = await transitionApInvoice({
            invoiceId,
            action,
            reason,
            comment,
          });

          setSelectedInvoice(result.item);

          await loadApprovalEvents(invoiceId);
          await loadInvoices();
        } catch (saveError) {
          setDetailError(resolveErrorMessage(saveError));
        } finally {
          setSaving(false);
        }
      })();
    },
    [loadApprovalEvents, loadInvoices],
  );

  useEffect(() => {
    if (mountedRef.current) {
      return;
    }

    mountedRef.current = true;
    void loadInvoices();
  }, [loadInvoices]);

  return {
    createOpen,
    setCreateOpen,
    invoices,
    visibleInvoices,

    selectedInvoiceId,
    selectedInvoice,

    approvalEvents,

    searchQuery,
    setSearchQuery,

    statusFilter,
    setStatusFilter,

    stageFilter,
    setStageFilter,

    currencyFilter,
    setCurrencyFilter,

    entityFilter,
    setEntityFilter,

    departmentFilter,
    setDepartmentFilter,

    sortMode,
    setSortMode,
    loading,
    detailLoading,
    timelineLoading,
    saving,

    error,
    detailError,
    timelineError,

    refresh: () => {
      void loadInvoices();
    },

    selectInvoice,
    saveInvoice,
    createInvoice,

    runTransition,
  };
}
