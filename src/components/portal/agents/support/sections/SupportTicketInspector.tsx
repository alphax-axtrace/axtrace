"use client";
import { useState } from "react";

import CruDocumentPreviewDrawer from "@/components/shared/cruDocuments/CruDocumentPreviewDrawer";
import AxStatusFlow from "@/components/shared/ui/AxStatusFlow";
import AxCopyButton from "@/components/shared/ui/AxCopyButton";
import {
  getPriorityClass,
  getPriorityLabelKey,
  getStatusClass,
  getStatusLabelKey,
  getSupportLevelLabelKey,
  getTypeLabelKey,
} from "../selectors";
import type { SupportTicketDetail, SupportTicketStatus } from "../types";

import {
  canStartWork,
  canWaitRequester,
  canResumeWork,
  canResolveTicket,
  canCloseTicket,
  isTerminalTicketStatus,
} from "../engine/status";

import { buildSupportTicketStatusFlow } from "../status/buildSupportTicketStatusFlow";
import SupportCommentComposer from "./SupportCommentComposer";
import SupportResolutionComposer from "./SupportResolutionComposer";
import SupportCollapsibleSection from "./SupportCollapsibleSection";
import AxIndeterminateProgress from "@/components/shared/ui/AxIndeterminateProgress";
import AxCollapseAllToggle from "@/components/shared/ui/AxCollapseAllToggle";
import AxMarkdownViewer from "@/components/shared/ui/AxMarkdownViewer";
type SupportInspectorSectionKey =
  | "workflow"
  | "resolution"
  | "conversation"
  | "details"
  | "documents"
  | "timeline";
type Props = {
  ticket: SupportTicketDetail | null;
  loading: boolean;
  error: string;

  onChangeStatus: (ticketRef: string, status: SupportTicketStatus) => void;

  onAddComment: (ticketRef: string, comment: string) => void;

  onResolveTicket: (ticketRef: string, resolutionSummary: string) => void;

  onUploadDocuments: (ticketRef: string, files: File[]) => Promise<void>;

  uploadingDocuments?: boolean;
  uploadStatusText?: string;

  t: (key: string) => string;
};
function buildDefaultOpenSections(): Record<
  SupportInspectorSectionKey,
  boolean
> {
  return {
    workflow: true,
    resolution: true,
    conversation: true,
    details: false,
    documents: false,
    timeline: false,
  };
}
function formatDate(value?: string): string {
  if (!value) return "-";

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return parsed.toLocaleString();
}

function formatRawValue(value?: string): string {
  const raw = String(value || "").trim();

  if (!raw) return "-";

  return raw
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function getCategoryLabelKey(value?: string): string {
  if (value === "general_support") {
    return "supportHub.categories.generalSupport";
  }

  if (value === "application") {
    return "supportHub.categories.application";
  }

  if (value === "mes_reporting") {
    return "supportHub.categories.mesReporting";
  }

  if (value === "integration") {
    return "supportHub.categories.integration";
  }

  if (value === "data_sync") {
    return "supportHub.categories.dataSync";
  }

  if (value === "access") {
    return "supportHub.categories.access";
  }

  if (value === "sales_traction") {
    return "supportHub.categories.salesTraction";
  }

  if (value === "support_hub") {
    return "supportHub.categories.supportHub";
  }

  if (value === "platform") {
    return "supportHub.categories.platform";
  }

  if (value === "scheduler") {
    return "supportHub.categories.scheduler";
  }

  if (value === "availability") {
    return "supportHub.categories.availability";
  }

  if (value === "whatsapp") {
    return "supportHub.categories.whatsapp";
  }

  if (value === "payroll") {
    return "supportHub.categories.payroll";
  }

  if (value === "quality_validation") {
    return "supportHub.categories.qualityValidation";
  }

  if (value === "control_tower") {
    return "supportHub.categories.controlTower";
  }

  if (value === "production_order") {
    return "supportHub.categories.productionOrder";
  }

  if (value === "reporting") {
    return "supportHub.categories.reporting";
  }

  return "";
}

function getGroupLabelKey(value?: string): string {
  if (value === "l1_support") {
    return "supportHub.groupL1Support";
  }

  if (value === "l2_support") {
    return "supportHub.groupL2Support";
  }

  if (value === "application_support") {
    return "supportHub.groupApplicationSupport";
  }

  if (value === "mes_support") {
    return "supportHub.groupMesSupport";
  }

  if (value === "integration_support") {
    return "supportHub.groupIntegrationSupport";
  }

  if (value === "service_delivery") {
    return "supportHub.groupServiceDelivery";
  }

  if (value === "service_manager") {
    return "supportHub.groupServiceManager";
  }

  return "";
}

function translateOrFormat(
  value: string | undefined,
  key: string,
  t: (key: string) => string,
): string {
  if (!value) return "-";

  if (!key) {
    return formatRawValue(value);
  }

  const translated = t(key);

  if (!translated || translated === key) {
    return formatRawValue(value);
  }

  return translated;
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

function InfoBlock({ label, value }: { label: string; value?: string }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-slate-50 px-3 py-2">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </div>
      <div className="mt-1 break-words text-sm font-medium text-slate-800">
        {value || "-"}
      </div>
    </div>
  );
}

export default function SupportTicketInspector({
  ticket,
  loading,
  error,
  onChangeStatus,
  onAddComment,
  onResolveTicket,
  onUploadDocuments,
  uploadingDocuments = false,
  uploadStatusText,
  t,
}: Props) {
  const [previewDoc, setPreviewDoc] = useState<
    NonNullable<SupportTicketDetail["documents"]>[number] | null
  >(null);
  const [openSections, setOpenSections] = useState<
    Record<SupportInspectorSectionKey, boolean>
  >(buildDefaultOpenSections());

  const allExpanded = Object.values(openSections).every(Boolean);

  function setSectionOpen(
    sectionKey: SupportInspectorSectionKey,
    open: boolean,
  ) {
    setOpenSections((current) => ({
      ...current,
      [sectionKey]: open,
    }));
  }

  function toggleAllSections() {
    const nextOpen = !allExpanded;

    setOpenSections({
      workflow: nextOpen,
      resolution: nextOpen,
      conversation: nextOpen,
      details: nextOpen,
      documents: nextOpen,
      timeline: nextOpen,
    });
  }
  if (loading) {
    return (
      <div className="rounded-[24px] border border-[rgba(148,163,184,0.18)] bg-white p-4 text-sm text-slate-500 shadow-[0_18px_40px_rgba(15,23,42,0.05)]">
        {t("supportHub.loadingTicket")}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-[24px] border border-red-100 bg-red-50 p-4 text-sm text-red-700">
        {error}
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="rounded-[24px] border border-[rgba(148,163,184,0.18)] bg-white p-4 text-sm text-slate-500 shadow-[0_18px_40px_rgba(15,23,42,0.05)]">
        {t("supportHub.selectTicket")}
      </div>
    );
  }

  const categoryLabel = translateOrFormat(
    ticket.category,
    getCategoryLabelKey(ticket.category),
    t,
  );

  const assignedGroupLabel = translateOrFormat(
    ticket.assigned_group,
    getGroupLabelKey(ticket.assigned_group),
    t,
  );

  const coordinatorGroupLabel = translateOrFormat(
    ticket.service_coordinator_group,
    getGroupLabelKey(ticket.service_coordinator_group),
    t,
  );

  const watcherGroupLabel = translateOrFormat(
    ticket.watcher_group,
    getGroupLabelKey(ticket.watcher_group),
    t,
  );

  const supportLevelLabel = ticket.support_level
    ? t(getSupportLevelLabelKey(ticket.support_level))
    : "-";

  const statusFlowSteps = buildSupportTicketStatusFlow(ticket.status, t);

  const isClosed = isTerminalTicketStatus(ticket.status);

  const hasResolutionSummary = Boolean(ticket.resolution_summary?.trim());
  return (
    <div className="rounded-[24px] border border-[rgba(148,163,184,0.18)] bg-white shadow-[0_18px_40px_rgba(15,23,42,0.05)] lg:min-h-0 lg:overflow-y-auto">
      <div className="border-b border-slate-100 p-4">
        <div className="flex items-center gap-1 text-xs font-semibold text-slate-500">
          <span className="truncate">{ticket.ticket_ref}</span>

          <AxCopyButton text={ticket.ticket_ref} size="xs" />
        </div>

        <div className="mt-1 text-lg font-bold text-slate-950">
          {ticket.title}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <Chip
            label={t(getPriorityLabelKey(ticket.priority))}
            className={getPriorityClass(ticket.priority)}
          />
          <Chip
            label={t(getTypeLabelKey(ticket.ticket_type))}
            className="bg-slate-50 text-slate-700 ring-slate-100"
          />
          {ticket.category ? (
            <Chip
              label={categoryLabel}
              className="bg-indigo-50 text-indigo-700 ring-indigo-100"
            />
          ) : null}
        </div>
      </div>

      <div className="space-y-3 p-4">
        <section>
          <div className="mb-2 flex items-center justify-between gap-3">
            <div className="text-sm font-bold">
              {t("supportHub.ticketActions")}
            </div>

            <AxCollapseAllToggle
              expanded={allExpanded}
              onToggle={toggleAllSections}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {canStartWork(ticket.status) && (
              <button
                type="button"
                onClick={() => onChangeStatus(ticket.ticket_ref, "in_progress")}
                className="rounded-full bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white"
              >
                {t("supportHub.startWork")}
              </button>
            )}

            {canWaitRequester(ticket.status) && (
              <button
                type="button"
                onClick={() =>
                  onChangeStatus(ticket.ticket_ref, "waiting_requester")
                }
                className="rounded-full bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white"
              >
                {t("supportHub.waitingRequester")}
              </button>
            )}

            {canResumeWork(ticket.status) && (
              <button
                type="button"
                onClick={() => onChangeStatus(ticket.ticket_ref, "in_progress")}
                className="rounded-full bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white"
              >
                {t("supportHub.resumeWork")}
              </button>
            )}

            {canCloseTicket(ticket.status) && (
              <button
                type="button"
                onClick={() => onChangeStatus(ticket.ticket_ref, "closed")}
                className="rounded-full bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white"
              >
                {t("supportHub.closeTicket")}
              </button>
            )}
          </div>
        </section>

        <SupportCollapsibleSection
          title={t("supportHub.workflow")}
          open={openSections.workflow}
          onOpenChange={(open) => setSectionOpen("workflow", open)}
          headerRight={
            <Chip
              label={t(getStatusLabelKey(ticket.status))}
              className={getStatusClass(ticket.status)}
            />
          }
        >
          <AxStatusFlow steps={statusFlowSteps} compact />
        </SupportCollapsibleSection>

        {hasResolutionSummary ? (
          <SupportCollapsibleSection
            title={t("supportHub.resolutionSummary")}
            open={openSections.resolution}
            onOpenChange={(open) => setSectionOpen("resolution", open)}
          >
            <div className="rounded-xl bg-emerald-50 px-4 py-3">
              <AxMarkdownViewer
                value={ticket.resolution_summary}
                className="text-emerald-900"
              />
            </div>
          </SupportCollapsibleSection>
        ) : null}

        <SupportCollapsibleSection
          title={t("supportHub.conversation")}
          badge={(ticket.comments?.length ?? 0) + 1}
          open={openSections.conversation}
          onOpenChange={(open) => setSectionOpen("conversation", open)}
        >
          <div className="space-y-3">
            <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
              <div className="mb-2 text-xs font-bold uppercase tracking-wide text-blue-700">
                {t("supportHub.customerRequest")}
              </div>

              <div className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-800">
                {ticket.description || "-"}
              </div>

              <div className="mt-3 text-xs text-slate-500">
                {ticket.requester_name || "-"} · {formatDate(ticket.created_at)}
              </div>
            </div>

            {!ticket.comments?.length ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-4 text-sm text-slate-500">
                {t("supportHub.noComments")}
              </div>
            ) : (
              ticket.comments.map((comment, index) => (
                <div
                  key={`${comment.created_at}-${index}`}
                  className="rounded-2xl border border-slate-100 bg-white p-4"
                >
                  <div className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                    {t("supportHub.supportReply")}
                  </div>

                  <div className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">
                    {comment.comment || "-"}
                  </div>

                  <div className="mt-3 text-xs text-slate-500">
                    {comment.author || comment.author_email || "-"} ·{" "}
                    {formatDate(comment.created_at)}
                  </div>
                </div>
              ))
            )}
          </div>
        </SupportCollapsibleSection>

        {!isClosed ? (
          <>
            <SupportCommentComposer
              ticketRef={ticket.ticket_ref}
              onAddComment={onAddComment}
              t={t}
            />

            {canResolveTicket(ticket.status) && (
              <SupportResolutionComposer
                ticketRef={ticket.ticket_ref}
                onResolve={onResolveTicket}
                t={t}
              />
            )}
          </>
        ) : null}

        <SupportCollapsibleSection
          title={t("supportHub.details")}
          open={openSections.details}
          onOpenChange={(open) => setSectionOpen("details", open)}
        >
          <div className="grid gap-2 sm:grid-cols-2">
            <InfoBlock
              label={t("supportHub.requesterName")}
              value={ticket.requester_name}
            />
            <InfoBlock
              label={t("supportHub.requesterEmail")}
              value={ticket.requester_email}
            />
            <InfoBlock
              label={t("supportHub.location")}
              value={ticket.location}
            />
            <InfoBlock label={t("supportHub.category")} value={categoryLabel} />
            <InfoBlock
              label={t("supportHub.assignedGroup")}
              value={assignedGroupLabel}
            />
            <InfoBlock
              label={t("supportHub.coordinatorGroup")}
              value={coordinatorGroupLabel}
            />
            <InfoBlock
              label={t("supportHub.watcherGroup")}
              value={watcherGroupLabel}
            />
            <InfoBlock
              label={t("supportHub.supportLevel")}
              value={supportLevelLabel}
            />
          </div>
        </SupportCollapsibleSection>

        <SupportCollapsibleSection
          title={t("supportHub.documents")}
          badge={ticket.documents?.length ?? 0}
          open={openSections.documents}
          onOpenChange={(open) => setSectionOpen("documents", open)}
        >
          <div className="mb-2 text-xs text-slate-500">
            {t("supportHub.documentPreviewEnabled")}
          </div>

          <div className="mb-3 space-y-2">
            <input
              type="file"
              multiple
              disabled={uploadingDocuments}
              onChange={(event) => {
                const files = Array.from(event.target.files ?? []);

                if (!files.length) {
                  return;
                }

                void onUploadDocuments(ticket.ticket_ref, files);

                event.currentTarget.value = "";
              }}
              className="block w-full text-sm disabled:cursor-not-allowed disabled:opacity-50"
            />

            {uploadingDocuments ? (
              <AxIndeterminateProgress
                label={
                  uploadStatusText || t("supportHub.cruDocuments.uploading")
                }
              />
            ) : null}
          </div>

          {!ticket.documents?.length ? (
            <div className="text-sm text-slate-500">
              {t("supportHub.noDocuments")}
            </div>
          ) : (
            <div className="space-y-2">
              {ticket.documents.map((doc, index) => {
                const documentKey = doc.s3_key ?? doc.filename ?? String(index);

                const isSelected =
                  previewDoc &&
                  (previewDoc.s3_key ?? previewDoc.filename) === documentKey;

                return (
                  <button
                    key={`${documentKey}-${index}`}
                    type="button"
                    onClick={() => setPreviewDoc(doc)}
                    className={[
                      "w-full rounded-2xl border p-3 text-left transition",
                      isSelected
                        ? "border-blue-500 bg-blue-50"
                        : "border-slate-100 hover:border-blue-200 hover:bg-blue-50/40",
                    ].join(" ")}
                  >
                    <div className="text-sm font-semibold text-slate-900">
                      {doc.filename || "-"}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      {formatRawValue(doc.document_type)} ·{" "}
                      {doc.content_type || "-"}
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <div className="text-xs text-slate-400">
                        {doc.uploaded_by || "-"} · {formatDate(doc.uploaded_at)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </SupportCollapsibleSection>

        <SupportCollapsibleSection
          title={t("supportHub.timeline")}
          badge={ticket.timeline?.length ?? 0}
          open={openSections.timeline}
          onOpenChange={(open) => setSectionOpen("timeline", open)}
        >
          {!ticket.timeline?.length ? (
            <div className="text-sm text-slate-500">
              {t("supportHub.noTimeline")}
            </div>
          ) : (
            <div className="space-y-2">
              {ticket.timeline.map((event, index) => (
                <div
                  key={`${event.event_type}-${index}`}
                  className="rounded-2xl border border-slate-100 p-3"
                >
                  <div className="text-sm font-semibold">
                    {event.summary || formatRawValue(event.event_type)}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {event.actor || "-"} · {formatDate(event.event_time)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </SupportCollapsibleSection>
      </div>

      <CruDocumentPreviewDrawer
        open={previewDoc !== null}
        document={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />
    </div>
  );
}
