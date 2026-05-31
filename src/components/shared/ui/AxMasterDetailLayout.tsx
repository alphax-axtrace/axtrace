/* ======================================================================
   src/components/shared/layout/AxMasterDetailLayout.tsx
   ====================================================================== */

"use client";

import type { ReactNode } from "react";

type Props = {
  master: ReactNode;
  detail: ReactNode;

  desktopColumnsClass?: string;
};

export default function AxMasterDetailLayout({
  master,
  detail,
  desktopColumnsClass = "lg:grid-cols-[420px_minmax(0,1fr)]",
}: Props) {
  return (
    <div
      className={[
        "grid gap-3",
        "lg:min-h-0",
        "lg:flex-1",
        desktopColumnsClass,
      ].join(" ")}
    >
      {master}
      {detail}
    </div>
  );
}