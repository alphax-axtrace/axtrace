/* ======================================================================
   src/components/shared/ui/AxMasterDetailLayout.tsx
   ====================================================================== */

"use client";

import type { ReactNode } from "react";

import AxDrawer from "@/components/shared/ui/AxDrawer";

type MobileMode = "stack" | "drawer";

type Props = {
  master: ReactNode;
  detail: ReactNode;

  desktopColumnsClass?: string;

  mobileMode?: MobileMode;
  detailOpen?: boolean;
  detailTitle?: string;
  detailSubtitle?: string;
  closeLabel?: string;
  onCloseDetail?: () => void;
};

export default function AxMasterDetailLayout({
  master,
  detail,
  desktopColumnsClass = "lg:grid-cols-[420px_minmax(0,1fr)]",
  mobileMode = "stack",
  detailOpen = false,
  detailTitle,
  detailSubtitle,
  closeLabel = "Close",
  onCloseDetail,
}: Props) {
  const useDrawer = mobileMode === "drawer";

function noop() {
  return undefined;
}

  return (
    <>
      <div
        className={[
          "grid gap-3",
          "lg:min-h-0",
          "lg:flex-1",
          desktopColumnsClass,
        ].join(" ")}
      >
        {master}

        {useDrawer ? (
          <div className="hidden lg:block lg:min-h-0">
            {detail}
          </div>
        ) : (
          detail
        )}
      </div>

      {useDrawer ? (
        <div className="lg:hidden">
          <AxDrawer
            open={detailOpen}
            title={detailTitle}
            subtitle={detailSubtitle}
            closeLabel={closeLabel}
            onClose={onCloseDetail ?? noop}
          >
            {detail}
          </AxDrawer>
        </div>
      ) : null}
    </>
  );
}