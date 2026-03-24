"use client";

/* ======================================================================
   src/components/claims/ClaimsWorkspaceView.tsx

   CHANGELOG (2026-03-24 +08:00)
   ----------------------------------------------------------------------
   i18n PATCH (Claims MVP Phase 1)

   - ✅ FIX: remove hardcoded "Claims Agent"
   - ✅ USE: useI18n() for translated title
   - ✅ KEY: uses existing dictionary key "platform.claimsAgent"
   - ✅ KEEP: statusLabel logic unchanged
   - ✅ KEEP: layout, props, and rendering unchanged
   - ✅ NO LOGIC CHANGE: purely display-layer fix

   ====================================================================== */

import { useI18n } from "@/i18n/LanguageProvider";

import ClaimsWorkspaceLayout from "./ClaimsWorkspaceLayout";
import ClaimsWorkspace from "./ui/ClaimsWorkspace";
import EmployeeDirectoryPage from "./ui/EmployeeDirectoryPage";

export default function ClaimsWorkspaceView({
  statusLabel = "Ready",
}: {
  statusLabel?: string;
}) {
  const { t } = useI18n(); // ✅ ADD

  return (
    <ClaimsWorkspaceLayout
      title={t("platform.claimsAgent")} // ✅ FIX
      subtitle={statusLabel}
      workspace="MAIN"
      leftPanel={<EmployeeDirectoryPage />}
    >
      <ClaimsWorkspace statusLabel={statusLabel} />
    </ClaimsWorkspaceLayout>
  );
}