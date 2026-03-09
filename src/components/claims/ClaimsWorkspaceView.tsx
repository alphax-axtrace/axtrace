// src/components/claims/ClaimsWorkspaceView.tsx

"use client";

import ClaimsWorkspaceLayout from "./ClaimsWorkspaceLayout";
import ClaimsWorkspace from "./ui/ClaimsWorkspace";
import EmployeeDirectoryPage from "./ui/EmployeeDirectoryPage";

export default function ClaimsWorkspaceView({
  statusLabel = "Ready",
}: {
  statusLabel?: string;
}) {
  return (
    <ClaimsWorkspaceLayout
      title="Claims Agent"
      subtitle={statusLabel}
      workspace="MAIN"
      leftPanel={<EmployeeDirectoryPage />}
    >
      <ClaimsWorkspace statusLabel={statusLabel} />
    </ClaimsWorkspaceLayout>
  );
}