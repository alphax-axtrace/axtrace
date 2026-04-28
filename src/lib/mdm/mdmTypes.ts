import type { OutletLocationRecord } from "@/components/mdm/outlets/outletMdmTypes";

/* =========================
   ACTIONS
   ========================= */

export type MdmAction =
  | "location.list"
  | "location.upsert";

/* =========================
   INPUT
   ========================= */

export type LocationListInput = {
  action: "location.list";
  tenant_id: string;
};

export type LocationUpsertInput = {
  action: "location.upsert";
  tenant_id: string;
  payload: OutletLocationRecord;
};

export type MdmRunInput =
  | LocationListInput
  | LocationUpsertInput;

/* =========================
   RESULT
   ========================= */

export type MdmRunResult<TData = unknown> = {
  ok: boolean;
  tenant_id?: string;
  count?: number;
  data?: TData;
  error?: string;
};

/* =========================
   STRONGER RESULT TYPES
   ========================= */

export type LocationListResult = MdmRunResult<
  OutletLocationRecord[]
>;

export type LocationUpsertResult = MdmRunResult<
  OutletLocationRecord | null
>;