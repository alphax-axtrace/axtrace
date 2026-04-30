"use client";

import DemoControlTowerHQView from "./demo/DemoControlTowerHQView";
import { DomainControlTowerView } from "./domain/DomainControlTowerView";

function isArmstrongContext(): boolean {
  if (typeof window === "undefined") return false;

  const host = window.location.host.toLowerCase();
  const params = new URLSearchParams(window.location.search);

  const tenant = (params.get("tenant") ?? "").toLowerCase();
  const devHost = (params.get("dev_host") ?? "").toLowerCase();

  return (
    tenant === "armstrong" ||
    host.includes("armstrong") ||
    devHost.includes("armstrong")
  );
}

export default function ControlTowerView() {
  if (isArmstrongContext()) {
    return <DomainControlTowerView tenantId="armstrong" domain="mes" />;
  }

  return <DemoControlTowerHQView />;
}