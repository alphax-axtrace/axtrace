/* ======================================================================
   src/lib/axCru/types.ts

   PURPOSE

   Shared strict types for AxTrace Generic CRU Gateway runtime.

   ----------------------------------------------------------------------
   CHANGELOG

   2026-05-12
   - ADD: Generic CRU runtime types
   - ADD: typed runtime response envelope
   - KEEP: opaque cursor handling
   - KEEP: no any
   ====================================================================== */

export interface AxCruCursor {
  pk: string;
  sk: string;
}

export type AxCruRunPayload = {
  limit?: number;
  view?: string;
  cursor?: AxCruCursor;
  input?: unknown;
} & Record<string, unknown>;

export interface AxCruRunInput {
  agent: string;
  entity: string;
  action: string;
  payload?: AxCruRunPayload;
}

export interface RunAxCruActionInput {
  body: AxCruRunInput;
  tenant: string;
  actor: string;
}

export interface AxCruRunResult {
  ok: boolean;
  request_id?: string;
  data?: unknown;
error?:
  | string
  | {
      code?: string;
      message?: string;
    };
  status?: number;
}
