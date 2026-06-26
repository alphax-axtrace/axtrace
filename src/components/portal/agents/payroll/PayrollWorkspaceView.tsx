"use client";

import { useEffect, useMemo, useState } from "react";

import AxMasterDetailLayout from "@/components/shared/ui/AxMasterDetailLayout";
import { axMobileSafePageClass } from "@/components/shared/ui/axResponsive";
import { useI18n } from "@/i18n/LanguageProvider";

import { usePayrollData } from "./hooks/usePayrollData";
import { PayrollRuntimeControls } from "./sections/PayrollRuntimeControls";
import { PayrollExportHistory } from "./sections/PayrollExportHistory";
import PayrollPreviewList from "./sections/PayrollPreviewList";
import { PayrollSummaryBar } from "./sections/PayrollSummaryBar";
import PayrollWorkerInspector from "./sections/PayrollWorkerInspector";

export type PayrollWorkspaceViewProps = {
  tenantId?: string;
  onRerun?: () => void;
};

export default function PayrollWorkspaceView(
  props: PayrollWorkspaceViewProps,
) {
  const { tenantId, onRerun } = props;
  const { t } = useI18n();

  const payroll = usePayrollData({
    tenantId,
    onRerun,
  });

  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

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

  const selectedWorkerIssues = useMemo(() => {
    if (!payroll.selectedWorkerId) {
      return [];
    }

    const issueItems = payroll.validationItems.filter(
      (issue) => issue.workerId === payroll.selectedWorkerId,
    );

    if (issueItems.length > 0) {
      return issueItems;
    }

    const selectedRow = payroll.previewItems.find(
      (row) => row.workerId === payroll.selectedWorkerId,
    );

    return (
      selectedRow?.warnings.map((warning) => ({
        payrollCycleId: selectedRow.payrollCycleId,
        workerId: selectedRow.workerId,
        workerName: selectedRow.workerName,
        issueType: warning,
        severity: selectedRow.status === "BLOCKED" ? "BLOCKER" : "WARNING",
        message: warning,
      })) ?? []
    );
  }, [payroll.previewItems, payroll.selectedWorkerId, payroll.validationItems]);

  function handleOpenWorker(workerId: string) {
    payroll.openWorkerDrawer(workerId);
    setMobileDetailOpen(true);
  }

  return (
    <div className="min-h-full w-full bg-[#f6f8fc] text-[#0f172a] lg:flex lg:h-full lg:min-h-0 lg:flex-col">
      <div
        className={[
          "mx-auto flex w-full max-w-[1400px] flex-col gap-3 px-3 py-4 sm:px-4 lg:h-full lg:min-h-0 lg:px-6",
          axMobileSafePageClass,
        ].join(" ")}
      >
        <div className="shrink-0 rounded-[24px] border border-[rgba(148,163,184,0.18)] bg-white p-5 shadow-[0_18px_40px_rgba(15,23,42,0.06)]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-[18px] font-bold">
                {t("payroll.title")}
              </div>

              <div className="mt-1 text-[13px] text-[#64748b]">
                {t("payroll.subtitle")}
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                void payroll.selectPayrollPeriod(
                  payroll.selectedStartDate,
                  payroll.selectedEndDate,
                )
              }
              disabled={payroll.loading}
              className="rounded-full bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-700 disabled:opacity-50"
            >
              {t("payroll.actions.refresh")}
            </button>
          </div>

          {payroll.error ? (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
              {payroll.error}
            </div>
          ) : null}
        </div>

        <PayrollRuntimeControls
          cycles={payroll.cycles}
          selectedCycleId={payroll.selectedCycleId}
          statusFilter={payroll.statusFilter}
          payTypeFilter={payroll.payTypeFilter}
          searchQuery={payroll.searchQuery}
          loading={payroll.loading}
          exporting={payroll.exporting}
          selectedStartDate={payroll.selectedStartDate}
          selectedEndDate={payroll.selectedEndDate}
          onSelectCycle={payroll.selectCycle}
          onPayrollPeriodChange={payroll.selectPayrollPeriod}
          onCreateCycle={payroll.createCycle}
          onGenerateSnapshot={payroll.generateSnapshot}
          onValidate={payroll.validate}
          onGeneratePreview={payroll.generatePreview}
          onExportExcel={payroll.exportExcel}
          onStatusFilterChange={payroll.setStatusFilter}
          onPayTypeFilterChange={payroll.setPayTypeFilter}
          onSearchQueryChange={payroll.setSearchQuery}
          t={t}
        />

        {/* <PayrollSummaryBar
          summary={payroll.validationSummary}
          t={t}
        /> */}

        <AxMasterDetailLayout
          mobileMode="drawer"
          detailOpen={mobileDetailOpen && Boolean(payroll.selectedWorkerId)}
          detailTitle={
            payroll.selectedWorkerPreview?.workerName ??
            t("payroll.drawer.noWorker")
          }
          detailSubtitle={payroll.selectedWorkerPreview?.workerId}
          closeLabel={t("common.close")}
          onCloseDetail={() => setMobileDetailOpen(false)}
          master={
            <PayrollPreviewList
              rows={payroll.filteredPreviewItems}
              selectedWorkerId={payroll.selectedWorkerId}
              loading={payroll.loadingPreview}
              onSelectWorker={handleOpenWorker}
              t={t}
            />
          }
          detail={
            <PayrollWorkerInspector
              row={payroll.selectedWorkerPreview}
              validationIssues={selectedWorkerIssues}
              loading={payroll.loadingPreview || payroll.loadingValidation}
              t={t}
            />
          }
        />

        {/* <PayrollExportHistory
          records={payroll.exportItems}
          loading={payroll.loadingExports}
          t={t}
        /> */}
      </div>
    </div>
  );
}