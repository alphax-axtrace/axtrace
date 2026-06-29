"use client";

import {
  getPriorityClass,
  getPriorityLabelKey,
  getStatusClass,
  getStatusLabelKey,
  getTypeLabelKey,
} from "../selectors";
import type { SupportTicketCompact } from "../types";
import AxCopyButton from "@/components/shared/ui/AxCopyButton";
type Props = {
  tickets: SupportTicketCompact[];
  selectedTicketRef: string | null;
  loading: boolean;
  onSelectTicket: (ticketRef: string) => void;
  t: (key: string) => string;
};

function formatDate(value?: string): string {
  if (!value) return "-";

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return parsed.toLocaleString();
}

function Chip({ label, className }: { label: string; className: string }) {
  return (
    <span
      className={[
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1",
        className,
      ].join(" ")}
    >
      {label}
    </span>
  );
}

export default function SupportTicketList({
  tickets,
  selectedTicketRef,
  loading,
  onSelectTicket,
  t,
}: Props) {
  return (
    <div className="flex min-h-0 flex-col rounded-[24px] border border-[rgba(148,163,184,0.18)] bg-white shadow-[0_18px_40px_rgba(15,23,42,0.05)] lg:min-h-0 lg:overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div>
          <div className="text-sm font-bold">{t("supportHub.ticket")}</div>
          <div className="text-xs text-slate-500">
            {tickets.length} {t("common.total")}
          </div>
        </div>
      </div>

      <div className="lg:h-full lg:min-h-0 lg:overflow-y-auto lg:pb-8">
        {loading ? (
          <div className="p-4 text-sm text-slate-500">
            {t("supportHub.loadingTickets")}
          </div>
        ) : tickets.length === 0 ? (
          <div className="p-4 text-sm text-slate-500">
            {t("supportHub.noTickets")}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 pb-6">
            {tickets.map((ticket) => {
              const active = ticket.ticket_ref === selectedTicketRef;

              return (
                <div
                  key={ticket.ticket_ref}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectTicket(ticket.ticket_ref)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onSelectTicket(ticket.ticket_ref);
                    }
                  }}
                  className={[
                    "block w-full cursor-pointer px-4 py-3 text-left transition",
                    active ? "bg-blue-50" : "bg-white hover:bg-slate-50",
                  ].join(" ")}
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 text-xs font-semibold text-slate-500">
                        <span className="truncate">{ticket.ticket_ref}</span>

                        <span
                          onClick={(event) => {
                            event.stopPropagation();
                          }}
                        >
                          <AxCopyButton text={ticket.ticket_ref} size="xs" />
                        </span>
                      </div>

                      <div className="mt-1 line-clamp-2 break-words text-sm font-bold text-slate-900">
                        {ticket.title}
                      </div>

                      <div className="mt-1 line-clamp-2 break-words text-xs text-slate-500 sm:truncate">
                        {ticket.location || "-"} ·{" "}
                        {t(getTypeLabelKey(ticket.ticket_type)) || "-"}
                      </div>
                    </div>

                    <div className="shrink-0 text-left text-[11px] text-slate-400 sm:text-right">
                      {formatDate(ticket.updated_at)}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <Chip
                      label={t(getStatusLabelKey(ticket.status))}
                      className={getStatusClass(ticket.status)}
                    />
                    <Chip
                      label={t(getPriorityLabelKey(ticket.priority))}
                      className={getPriorityClass(ticket.priority)}
                    />
                    {ticket.category ? (
                      <Chip
                        label={t(
                          `supportHub.categories.${String(ticket.category)
                            .trim()
                            .toLowerCase()}`,
                        )}
                        className="bg-slate-50 text-slate-700 ring-slate-100"
                      />
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
