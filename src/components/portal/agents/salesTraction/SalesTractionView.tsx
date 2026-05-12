"use client";

/* ======================================================================
   src/components/portal/agents/salesTraction/SalesTractionView.tsx

   PURPOSE

   Tenant-aware runtime switch for Sales Traction.

   ARCHITECTURE

   alphaxtec context
   → real operational runtime

   everything else
   → demo runtime

   IMPORTANT

   Explicit context only.
   Prevents localhost/session leakage.

   ----------------------------------------------------------------------
   CHANGELOG

   2026-05-12
   - FIX: demo runtime leaking real data
   - ALIGN: Control Tower runtime architecture
   - KEEP: explicit tenant resolution
   ====================================================================== */

import DemoSalesTractionView from "./demo/DemoSalesTractionView";
import DomainSalesTractionView from "./domain/DomainSalesTractionView";

function isAlphaxtecContext(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  const host =
    window.location.host.toLowerCase();

  const params =
    new URLSearchParams(
      window.location.search,
    );

  const tenant =
    (
      params.get("tenant") ?? ""
    ).toLowerCase();

  const devHost =
    (
      params.get("dev_host") ?? ""
    ).toLowerCase();

  return (
    tenant === "alphaxtec" ||
    host.includes("alphaxtec") ||
    devHost.includes(
      "alphaxtec",
    )
  );
}

export default function SalesTractionView() {
  if (isAlphaxtecContext()) {
    return (
      <DomainSalesTractionView />
    );
  }

  return (
    <DemoSalesTractionView />
  );
}