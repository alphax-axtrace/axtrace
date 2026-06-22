"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";

import { getTenantBadgeLabelFromBrowser } from "@/components/portal/TenantBadge";
import AxMasterDetailLayout from "@/components/shared/ui/AxMasterDetailLayout";
import { useI18n } from "@/i18n/LanguageProvider";

import { useSupportData } from "./hooks/useSupportData";
import { getSupportTenantConfig } from "./supportConfig";
import SupportCreateTicketDialog from "./sections/SupportCreateTicketDialog";
import SupportRuntimeControls from "./sections/SupportRuntimeControls";
import SupportTicketInspector from "./sections/SupportTicketInspector";
import SupportTicketList from "./sections/SupportTicketList";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
function isMobileViewport(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  return window.matchMedia("(max-width: 1023px)").matches;
}

export default function SupportHubView() {
  const { t } = useI18n();
  const searchParams = useSearchParams();

  const initialTicketRef = useMemo(() => {
    const open = searchParams?.get("open")?.trim().toLowerCase() ?? "";
    const ticketRef = searchParams?.get("ticket_ref")?.trim() ?? "";

    if (open !== "ticket") {
      return null;
    }

    return ticketRef || null;
  }, [searchParams]);

  const support = useSupportData({
    initialTicketRef,
  });
  const [requesterName, setRequesterName] = useState("");

  const [requesterEmail, setRequesterEmail] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadCurrentUser() {
      try {
        const result = await getCurrentUser();

        if (cancelled || !result || !result.ok) {
          return;
        }

        const profile = result.userProfile;

        const email =
          profile?.email ??
          result.currentEmail ??
          result.context?.sessionUser?.email ??
          "";

        const name =
          profile?.displayName ?? result.context?.sessionUser?.userId ?? email;

        setRequesterName(name);
        setRequesterEmail(email);
      } catch {
        if (!cancelled) {
          setRequesterName("");
          setRequesterEmail("");
        }
      }
    }

    void loadCurrentUser();

    return () => {
      cancelled = true;
    };
  }, []);

  const [createOpen, setCreateOpen] = useState(false);

  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  const [uploadingDocuments, setUploadingDocuments] = useState(false);

  useEffect(() => {
    if (!mobileDetailOpen) {
      return;
    }

    function closeIfDesktop() {
      if (
        typeof window !== "undefined" &&
        window.matchMedia("(min-width: 1024px)").matches
      ) {
        setMobileDetailOpen(false);
      }
    }

    closeIfDesktop();

    window.addEventListener("resize", closeIfDesktop);

    return () => {
      window.removeEventListener("resize", closeIfDesktop);
    };
  }, [mobileDetailOpen]);

  const tenantSlug =
    getTenantBadgeLabelFromBrowser().split("•")[0]?.trim().toLowerCase() || "";

  const supportTenantConfig = getSupportTenantConfig(tenantSlug);

  function handleSelectTicket(ticketRef: string) {
    support.selectTicket(ticketRef);

    if (isMobileViewport()) {
      setMobileDetailOpen(true);
    }
  }
  async function handleUploadDocuments(
    ticketRef: string,
    files: File[],
  ): Promise<void> {
    setUploadingDocuments(true);

    try {
      await support.uploadTicketDocuments(ticketRef, files);
    } finally {
      setUploadingDocuments(false);
    }
  }

  return (
    <div className="min-h-full w-full bg-[#f6f8fc] text-[#0f172a] lg:flex lg:h-full lg:min-h-0 lg:flex-col">
      <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-3 px-3 py-4 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:px-4 lg:h-full lg:min-h-0 lg:px-6 lg:pb-4">
        <div className="shrink-0 rounded-[24px] border border-[rgba(148,163,184,0.18)] bg-white p-5 shadow-[0_18px_40px_rgba(15,23,42,0.06)]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="text-[18px] font-bold">
                {t("supportHub.title")}
              </div>

              <div className="mt-1 text-[13px] text-[#64748b]">
                {t("supportHub.subtitle")}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex h-10 items-center justify-center rounded-full bg-blue-600 px-4 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.98]"
            >
              + {t("supportHub.createTicket")}
            </button>
          </div>

          {support.error ? (
            <div className="mt-3 rounded-2xl bg-red-50 px-3 py-2 text-sm text-red-700">
              {support.error}
            </div>
          ) : null}
        </div>

        <div className="shrink-0">
          <SupportRuntimeControls
            searchQuery={support.searchQuery}
            onSearchQueryChange={support.setSearchQuery}
            statusFilter={support.statusFilter}
            onStatusFilterChange={support.setStatusFilter}
            priorityFilter={support.priorityFilter}
            onPriorityFilterChange={support.setPriorityFilter}
            typeFilter={support.typeFilter}
            onTypeFilterChange={support.setTypeFilter}
            categoryFilter={support.categoryFilter}
            onCategoryFilterChange={support.setCategoryFilter}
            categoryOptions={supportTenantConfig.categories}
            sortMode={support.sortMode}
            onSortModeChange={support.setSortMode}
            t={t}
          />
        </div>

        <AxMasterDetailLayout
          mobileMode="drawer"
          detailOpen={mobileDetailOpen && Boolean(support.selectedTicketRef)}
          detailTitle={support.selectedTicketRef ?? t("supportHub.ticket")}
          detailSubtitle={support.selectedTicket?.title}
          closeLabel={t("common.close")}
          onCloseDetail={() => setMobileDetailOpen(false)}
          master={
            <SupportTicketList
              tickets={support.visibleTickets}
              selectedTicketRef={support.selectedTicketRef}
              loading={support.loading}
              onSelectTicket={handleSelectTicket}
              t={t}
            />
          }
          detail={
            <SupportTicketInspector
              ticket={support.selectedTicket}
              loading={support.detailLoading}
              error={support.detailError}
              onChangeStatus={support.changeTicketStatus}
              onAddComment={support.addComment}
              onResolveTicket={support.resolveTicket}
              onUploadDocuments={handleUploadDocuments}
              uploadingDocuments={uploadingDocuments}
              uploadStatusText={
                uploadingDocuments
                  ? t("supportHub.cruDocuments.uploading")
                  : undefined
              }
              t={t}
            />
          }
        />
      </div>

      <SupportCreateTicketDialog
        open={createOpen}
        saving={support.saving}
        tenantConfig={supportTenantConfig}
        requesterName={requesterName}
        requesterEmail={requesterEmail}
        onClose={() => setCreateOpen(false)}
        onSubmit={(input, files) => {
          support.createTicket(input, files);
          setCreateOpen(false);
        }}
        t={t}
      />
    </div>
  );
}
