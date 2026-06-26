"use client";

import { useI18n } from "@/i18n/LanguageProvider";
import { axMobileSafePageClass } from "@/components/shared/ui/axResponsive";
import { usePayrollData } from "./hooks/usePayrollData";
import { PayrollCycleToolbar } from "./sections/PayrollCycleToolbar";
import { PayrollSummaryBar } from "./sections/PayrollSummaryBar";
import { PayrollPreviewTable } from "./sections/PayrollPreviewTable";
import { PayrollExportHistory } from "./sections/PayrollExportHistory";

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
              onClick={() => void payroll.refresh()}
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

        <PayrollCycleToolbar
          cycles={payroll.cycles}
          selectedCycleId={payroll.selectedCycleId}
          statusFilter={payroll.statusFilter}
          payTypeFilter={payroll.payTypeFilter}
          searchQuery={payroll.searchQuery}
          loading={payroll.loading}
          exporting={payroll.exporting}
          onSelectCycle={payroll.selectCycle}
          onCreateCycle={payroll.createCycle}
          onGenerateSnapshot={payroll.generateSnapshot}
          onValidate={payroll.validate}
          onGeneratePreview={payroll.generatePreview}
          onExportExcel={payroll.exportExcel}
          onStatusFilterChange={payroll.setStatusFilter}
          onPayTypeFilterChange={payroll.setPayTypeFilter}
          onSearchQueryChange={payroll.setSearchQuery}
        />

        <PayrollSummaryBar summary={payroll.validationSummary} />

        <PayrollPreviewTable
          rows={payroll.filteredPreviewItems}
          loading={payroll.loadingPreview}
          onOpenWorker={payroll.openWorkerDrawer}
        />

        <PayrollExportHistory
          records={payroll.exportItems}
          loading={payroll.loadingExports}
        />
      </div>
    </div>
  );
}