"use client";

/* ======================================================================
   src/components/portal/agents/support/hooks/useSupportData.ts
   ====================================================================== */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type {
  SupportTicketCompact,
  SupportTicketCreateInput,
  SupportTicketDetail,
  SupportTicketStatus,
  SupportTicketUpdateInput,
} from "../types";
import {
  sortSupportTickets,
  type SupportTicketSortMode,
} from "../utils/ticketSort";
import { uploadDocuments } from "@/lib/cruDocuments/uploadDocuments";

export type SupportFilterValue = "all" | string;

type SupportCursor = {
  pk: string;
  sk: string;
};

type UseSupportDataInput = {
  initialTicketRef?: string | null;
};
type SupportListResponse = {
  ok: boolean;
  request_id?: string;
  data?: {
    items?: SupportTicketCompact[];
    count?: number;
    limit?: number;
    next_cursor?: SupportCursor | null;
    has_more?: boolean;
    view?: string;
  };
  error?:
    | string
    | {
        code?: string;
        message?: string;
      };
  status?: number;
};

type SupportGetResponse = {
  ok: boolean;
  request_id?: string;
  data?: {
    item?: SupportTicketDetail;
  };
  error?:
    | string
    | {
        code?: string;
        message?: string;
      };
  status?: number;
};

type SupportUpsertResponse = {
  ok: boolean;
  request_id?: string;
  data?: {
    ok?: boolean;
    created?: boolean;
    ticket?: SupportTicketDetail;
  };
  error?:
    | string
    | {
        code?: string;
        message?: string;
      };
  status?: number;
};

type UseSupportDataResult = {
  tickets: SupportTicketCompact[];
  visibleTickets: SupportTicketCompact[];

  sortMode: SupportTicketSortMode;
  setSortMode: (value: SupportTicketSortMode) => void;

  selectedTicketRef: string | null;
  selectedTicket: SupportTicketDetail | null;

  searchQuery: string;
  setSearchQuery: (value: string) => void;

  statusFilter: SupportFilterValue;
  setStatusFilter: (value: SupportFilterValue) => void;

  priorityFilter: SupportFilterValue;
  setPriorityFilter: (value: SupportFilterValue) => void;

  typeFilter: SupportFilterValue;
  setTypeFilter: (value: SupportFilterValue) => void;

  categoryFilter: SupportFilterValue;
  setCategoryFilter: (value: SupportFilterValue) => void;

  loading: boolean;
  detailLoading: boolean;
  saving: boolean;

  error: string;
  detailError: string;

  refresh: () => void;
  selectTicket: (ticketRef: string) => void;

  createTicket: (input: SupportTicketCreateInput, files?: File[]) => void;
  updateTicket: (input: SupportTicketUpdateInput) => void;

  uploadTicketDocuments: (ticketRef: string, files: File[]) => void;

  changeTicketStatus: (ticketRef: string, status: SupportTicketStatus) => void;
  addComment: (ticketRef: string, comment: string) => void;
  resolveTicket: (ticketRef: string, resolutionSummary: string) => void;
};

const PAGE_LIMIT = 25;

function normalize(value?: string | number | null): string {
  return String(value ?? "").trim();
}

function normalizeLower(value?: string | number | null): string {
  return normalize(value).toLowerCase();
}

function resolveErrorMessage(error: unknown): string {
  if (typeof error === "string") {
    return error;
  }

  if (error && typeof error === "object" && "message" in error) {
    const message = (error as { message?: unknown }).message;

    if (typeof message === "string") {
      return message;
    }
  }

  return "Unknown error";
}

function mergeTickets(
  current: SupportTicketCompact[],
  incoming: SupportTicketCompact[],
): SupportTicketCompact[] {
  const merged = new Map<string, SupportTicketCompact>();

  current.forEach((item) => {
    merged.set(item.ticket_ref, item);
  });

  incoming.forEach((item) => {
    merged.set(item.ticket_ref, item);
  });

  return Array.from(merged.values());
}

function matchesSearch(
  ticket: SupportTicketCompact,
  searchQuery: string,
): boolean {
  const query = normalizeLower(searchQuery);

  if (!query) {
    return true;
  }

  const searchable = [
    ticket.ticket_ref,
    ticket.title,
    ticket.status,
    ticket.priority,
    ticket.ticket_type,
    ticket.location,
    ticket.category,
    ticket.requester_name,
    ticket.requester_email,
    ticket.assigned_group,
    ticket.service_coordinator_group,
    ticket.watcher_group,
    ticket.support_level,
    ticket.created_by,
    ticket.updated_by,
  ]
    .map((value) => normalizeLower(value))
    .join(" ");

  return searchable.includes(query);
}

async function fetchTickets(
  cursor?: SupportCursor,
): Promise<SupportListResponse> {
  const response = await fetch("/api/ax-cru/run", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "same-origin",
    cache: "no-store",
    body: JSON.stringify({
      agent: "support",
      entity: "ticket",
      action: "list",
      payload: {
        limit: PAGE_LIMIT,
        view: "compact",
        ...(cursor ? { cursor } : {}),
      },
    }),
  });

  return (await response.json()) as SupportListResponse;
}

async function fetchTicketDetail(
  ticketRef: string,
): Promise<SupportGetResponse> {
  const response = await fetch("/api/ax-cru/run", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "same-origin",
    cache: "no-store",
    body: JSON.stringify({
      agent: "support",
      entity: "ticket",
      action: "get",
      payload: {
        ticket_ref: ticketRef,
      },
    }),
  });

  return (await response.json()) as SupportGetResponse;
}

async function upsertTicket(
  input: SupportTicketCreateInput | SupportTicketUpdateInput,
): Promise<SupportUpsertResponse> {
  const response = await fetch("/api/ax-cru/run", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "same-origin",
    cache: "no-store",
    body: JSON.stringify({
      agent: "support",
      entity: "ticket",
      action: "upsert",
      payload: {
        input,
      },
    }),
  });

  return (await response.json()) as SupportUpsertResponse;
}
function buildTimelineEvent(eventType: string, summary: string, actor: string) {
  return {
    event_type: eventType,
    summary,
    actor,
    event_time: new Date().toISOString(),
  };
}
export function useSupportData(
  input: UseSupportDataInput = {},
): UseSupportDataResult {
  const mountedRef = useRef<boolean>(false);
  const initialTicketHandledRef = useRef<boolean>(false);
  const ticketsRef = useRef<SupportTicketCompact[]>([]);
  const nextCursorRef = useRef<SupportCursor | undefined>(undefined);

  const initialTicketRef = useMemo(() => {
    return normalize(input.initialTicketRef) || null;
  }, [input.initialTicketRef]);

  const [tickets, setTickets] = useState<SupportTicketCompact[]>([]);
  const [selectedTicketRef, setSelectedTicketRef] = useState<string | null>(
    null,
  );
  const [selectedTicket, setSelectedTicket] =
    useState<SupportTicketDetail | null>(null);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<SupportFilterValue>("all");
  const [priorityFilter, setPriorityFilter] =
    useState<SupportFilterValue>("all");
  const [typeFilter, setTypeFilter] = useState<SupportFilterValue>("all");
  const [categoryFilter, setCategoryFilter] =
    useState<SupportFilterValue>("all");
  const [sortMode, setSortMode] = useState<SupportTicketSortMode>("newest");

  const [loading, setLoading] = useState<boolean>(true);
  const [detailLoading, setDetailLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);

  const [error, setError] = useState<string>("");
  const [detailError, setDetailError] = useState<string>("");

  useEffect(() => {
    ticketsRef.current = tickets;
  }, [tickets]);

  const visibleTickets = useMemo(() => {
    const filteredTickets = tickets.filter((ticket) => {
      if (statusFilter !== "all" && ticket.status !== statusFilter) {
        return false;
      }

      if (priorityFilter !== "all" && ticket.priority !== priorityFilter) {
        return false;
      }

      if (typeFilter !== "all" && ticket.ticket_type !== typeFilter) {
        return false;
      }
      if (categoryFilter !== "all" && ticket.category !== categoryFilter) {
        return false;
      }

      return matchesSearch(ticket, searchQuery);
    });

    return sortSupportTickets(filteredTickets, sortMode);
  }, [
    tickets,
    searchQuery,
    statusFilter,
    priorityFilter,
    typeFilter,
    sortMode,
    categoryFilter,
  ]);

  const loadTickets = useCallback(
    async (mode: "refresh" | "more") => {
      if (mode === "more" && !nextCursorRef.current) {
        return;
      }

      try {
        if (mode === "refresh") {
          setLoading(true);
          setTickets([]);
          setError("");
          nextCursorRef.current = undefined;
        }

        const result = await fetchTickets(
          mode === "more" ? nextCursorRef.current : undefined,
        );

        if (!result.ok) {
          setError(
            result.error
              ? resolveErrorMessage(result.error)
              : "SUPPORT_LIST_FAILED",
          );
          return;
        }

        const incoming = sortSupportTickets(result.data?.items ?? [], sortMode);

        const initialTicketExists =
          Boolean(initialTicketRef) &&
          incoming.some((item) => item.ticket_ref === initialTicketRef);

        const currentTicketExists =
          Boolean(selectedTicketRef) &&
          incoming.some((item) => item.ticket_ref === selectedTicketRef);

        const shouldDirectLoadInitialTicket =
          mode === "refresh" &&
          !initialTicketHandledRef.current &&
          Boolean(initialTicketRef) &&
          !initialTicketExists;

        const fallbackTicketRef = currentTicketExists
          ? selectedTicketRef
          : (incoming[0]?.ticket_ref ?? null);

        const nextSelectedTicketRef =
          !initialTicketHandledRef.current && initialTicketExists
            ? initialTicketRef
            : fallbackTicketRef;

        if (mode === "refresh" && !initialTicketHandledRef.current) {
          initialTicketHandledRef.current = true;
        }

        setTickets((current) =>
          mode === "more"
            ? sortSupportTickets(mergeTickets(current, incoming), sortMode)
            : incoming,
        );

        nextCursorRef.current = result.data?.next_cursor ?? undefined;

        if (mode === "refresh") {
          if (shouldDirectLoadInitialTicket && initialTicketRef) {
            setSelectedTicketRef(initialTicketRef);
            setDetailLoading(true);
            setDetailError("");

            const detailResult = await fetchTicketDetail(initialTicketRef);

            if (detailResult.ok && detailResult.data?.item) {
              setSelectedTicket(detailResult.data.item);
              return;
            }

            setSelectedTicketRef(fallbackTicketRef);

            if (!fallbackTicketRef) {
              setSelectedTicket(null);
            }

            setDetailError("");
            return;
          }

          setSelectedTicketRef(nextSelectedTicketRef);

          if (!nextSelectedTicketRef) {
            setSelectedTicket(null);
          }
        }
      } catch (loadError) {
        setError(
          loadError instanceof Error
            ? loadError.message
            : "SUPPORT_LIST_FAILED",
        );
      } finally {
        setLoading(false);
        setDetailLoading(false);
      }
    },
    [initialTicketRef, selectedTicketRef, sortMode],
  );

  const selectTicket = useCallback((ticketRef: string) => {
    setSelectedTicketRef(ticketRef);
    setDetailLoading(true);
    setDetailError("");

    void (async () => {
      try {
        const result = await fetchTicketDetail(ticketRef);

        if (!result.ok) {
          setSelectedTicket(null);
          setDetailError(
            result.error
              ? resolveErrorMessage(result.error)
              : "SUPPORT_GET_FAILED",
          );
          return;
        }

        setSelectedTicket(result.data?.item ?? null);
      } catch (detailLoadError) {
        setSelectedTicket(null);
        setDetailError(
          detailLoadError instanceof Error
            ? detailLoadError.message
            : "SUPPORT_GET_FAILED",
        );
      } finally {
        setDetailLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (mountedRef.current) {
      return;
    }

    mountedRef.current = true;
    void loadTickets("refresh");
  }, [loadTickets]);

  useEffect(() => {
    if (!selectedTicketRef) {
      return;
    }

    selectTicket(selectedTicketRef);
  }, [selectedTicketRef, selectTicket]);

  const createTicket = useCallback(
    (input: SupportTicketCreateInput, files: File[] = []): void => {
      setSaving(true);
      setError("");

      void (async () => {
        try {
          const result = await upsertTicket(input);

          if (!result.ok || result.data?.ok === false) {
            throw new Error(
              result.error
                ? resolveErrorMessage(result.error)
                : "SUPPORT_CREATE_FAILED",
            );
          }

          const ticketRef = result.data?.ticket?.ticket_ref;

          if (files.length > 0 && !ticketRef) {
            throw new Error("SUPPORT_UPLOAD_MISSING_TICKET_REF");
          }

          if (ticketRef && files.length > 0) {
            const uploadResult = await uploadDocuments({
              targetAgent: "support",
              targetEntity: "ticket",
              targetEntityId: ticketRef,
              files,
            });

            const updateResult = await upsertTicket({
              ticket_ref: ticketRef,
              updates: {
                documents: uploadResult.documents,
              },
            });

            if (!updateResult.ok || updateResult.data?.ok === false) {
              throw new Error(
                updateResult.error
                  ? resolveErrorMessage(updateResult.error)
                  : "SUPPORT_DOCUMENT_UPDATE_FAILED",
              );
            }
          }

          await loadTickets("refresh");

          if (ticketRef) {
            selectTicket(ticketRef);
          }
        } catch (saveError) {
          setError(
            saveError instanceof Error
              ? saveError.message
              : "SUPPORT_CREATE_FAILED",
          );
        } finally {
          setSaving(false);
        }
      })();
    },
    [loadTickets, selectTicket],
  );

  const updateTicket = useCallback(
    (input: SupportTicketUpdateInput): void => {
      setSaving(true);
      setDetailError("");

      void (async () => {
        try {
          const result = await upsertTicket(input);

          if (!result.ok || result.data?.ok === false) {
            throw new Error(
              result.error
                ? resolveErrorMessage(result.error)
                : "SUPPORT_UPDATE_FAILED",
            );
          }

          await loadTickets("refresh");

          const ticketRef = result.data?.ticket?.ticket_ref || input.ticket_ref;

          if (ticketRef) {
            selectTicket(ticketRef);
          }
        } catch (saveError) {
          setDetailError(
            saveError instanceof Error
              ? saveError.message
              : "SUPPORT_UPDATE_FAILED",
          );
        } finally {
          setSaving(false);
        }
      })();
    },
    [loadTickets, selectTicket],
  );

  const uploadTicketDocuments = useCallback(
    (ticketRef: string, files: File[]): void => {
      if (!ticketRef || !files.length) {
        return;
      }

      setSaving(true);
      setDetailError("");

      void (async () => {
        try {
          const latestResult = await fetchTicketDetail(ticketRef);

          if (!latestResult.ok) {
            throw new Error(
              latestResult.error
                ? resolveErrorMessage(latestResult.error)
                : "SUPPORT_GET_FAILED",
            );
          }

          const latestTicket = latestResult.data?.item ?? selectedTicket;

          const existingDocuments = latestTicket?.documents ?? [];

          const uploadResult = await uploadDocuments({
            targetAgent: "support",
            targetEntity: "ticket",
            targetEntityId: ticketRef,
            files,
          });

          const updateResult = await upsertTicket({
            ticket_ref: ticketRef,
            updates: {
              documents: [...existingDocuments, ...uploadResult.documents],
            },
          });

          if (!updateResult.ok || updateResult.data?.ok === false) {
            throw new Error(
              updateResult.error
                ? resolveErrorMessage(updateResult.error)
                : "SUPPORT_DOCUMENT_UPDATE_FAILED",
            );
          }

          const detailResult = await fetchTicketDetail(ticketRef);

          if (detailResult.ok) {
            setSelectedTicket(detailResult.data?.item ?? null);
          }

          void loadTickets("refresh");
        } catch (uploadError) {
          setDetailError(
            uploadError instanceof Error
              ? uploadError.message
              : "SUPPORT_DOCUMENT_UPLOAD_FAILED",
          );
        } finally {
          setSaving(false);
        }
      })();
    },
    [loadTickets, selectedTicket],
  );

  const changeTicketStatus = useCallback(
    (ticketRef: string, status: SupportTicketStatus): void => {
      if (!selectedTicket) {
        return;
      }

      let summary = "Status changed";

      if (status === "in_progress") {
        summary = "Work started";
      } else if (status === "waiting_requester") {
        summary = "Waiting for requester response";
      } else if (status === "resolved") {
        summary = "Ticket resolved";
      } else if (status === "closed") {
        summary = "Ticket closed";
      }

      updateTicket({
        ticket_ref: ticketRef,

        updates: {
          status,

          timeline: [
            ...(selectedTicket.timeline ?? []),

            buildTimelineEvent(
              "status_changed",
              summary,
              selectedTicket.updated_by || "Current User",
            ),
          ],
        },
      });
    },
    [selectedTicket, updateTicket],
  );
  const addComment = useCallback(
    (ticketRef: string, commentText: string): void => {
      if (!selectedTicket) {
        return;
      }

      const comments = [
        ...(selectedTicket.comments ?? []),

        {
          author: "Current User",
          comment: commentText,
          created_at: new Date().toISOString(),
        },
      ];

      updateTicket({
        ticket_ref: ticketRef,

        updates: {
          comments,

          timeline: [
            ...(selectedTicket.timeline ?? []),

            buildTimelineEvent(
              "comment_added",
              "Comment added",
              selectedTicket.updated_by || "Current User",
            ),
          ],
        },
      });
    },
    [selectedTicket, updateTicket],
  );
  const resolveTicket = useCallback(
    (ticketRef: string, resolutionSummary: string): void => {
      if (!selectedTicket) {
        return;
      }

      updateTicket({
        ticket_ref: ticketRef,
        updates: {
          status: "resolved",
          resolution_summary: resolutionSummary,

          timeline: [
            ...(selectedTicket.timeline ?? []),

            buildTimelineEvent(
              "ticket_resolved",
              "Ticket resolved",
              selectedTicket.updated_by || "Current User",
            ),
          ],
        },
      });
    },
    [selectedTicket, updateTicket],
  );
  return {
    tickets,
    visibleTickets,

    selectedTicketRef,
    selectedTicket,

    searchQuery,
    setSearchQuery,

    statusFilter,
    setStatusFilter,

    priorityFilter,
    setPriorityFilter,

    typeFilter,
    setTypeFilter,

    categoryFilter,
    setCategoryFilter,

    sortMode,
    setSortMode,

    loading,
    detailLoading,
    saving,

    error,
    detailError,

    refresh: () => {
      void loadTickets("refresh");
    },

    selectTicket,

    createTicket,
    updateTicket,
    uploadTicketDocuments,
    changeTicketStatus,
    addComment,
    resolveTicket,
  };
}
