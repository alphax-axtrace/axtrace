import { getLocationList } from "./getLocationList";
import type { MdmRunInput, MdmRunResult } from "./mdmTypes";

export async function runMdmAction(input: MdmRunInput): Promise<MdmRunResult> {
  const tenantId = input.tenant_id.trim().toLowerCase();

  if (!tenantId) {
    return {
      ok: false,
      tenant_id: "",
      error: "tenant_id is required",
    };
  }

  if (input.action === "location.list") {
    const data = await getLocationList(tenantId);

    return {
      ok: true,
      tenant_id: tenantId,
      count: data.length,
      data,
    };
  }

  if (input.action === "location.upsert") {
    return {
      ok: false,
      tenant_id: tenantId,
      error: "Outlet writes must use /api/scheduler/master/outlet/upsert",
    };
  }

  return {
    ok: false,
    tenant_id: tenantId,
    error: "Unsupported MDM action",
  };
}
