import { runAxCruAction } from "@/lib/axCru/runAxCruAction";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";

import type {
  ValidationCase,
  ValidationCaseGetResponse,
  ValidationCaseListResponse,
  ValidationCaseUpdate,
  ValidationCursor,
  ValidationGenerationDomain,
  ValidationGenerationResponse,
} from "../types";

export type ValidationCasesAdapter = {
  listCases: (
    limit: number,
    cursor?: ValidationCursor,
  ) => Promise<ValidationCaseListResponse>;

  getCase: (
    caseId: string,
  ) => Promise<ValidationCaseGetResponse>;

  updateCase: (
    caseId: string,
    updates: ValidationCaseUpdate,
  ) => Promise<void>;

  generateMissingCases: (
    domain?: ValidationGenerationDomain,
    plant?: string,
  ) => Promise<ValidationGenerationResponse>;
};

function isObject(
  value: unknown,
): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readNestedData(
  value: unknown,
): unknown {
  if (!isObject(value)) {
    return value;
  }

  const data = value.data;

  if (isObject(data) && "data" in data) {
    return data.data;
  }

  return data ?? value;
}

function readNumber(
  value: unknown,
): number {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : 0;
}

function readString(
  value: unknown,
): string {
  return typeof value === "string" ? value : "";
}

function parseCursor(
  value: unknown,
): ValidationCursor | undefined {
  if (!isObject(value)) {
    return undefined;
  }

  const pk = readString(value.pk);
  const sk = readString(value.sk);

  if (!pk || !sk) {
    return undefined;
  }

  return { pk, sk };
}

function parseListResponse(
  value: unknown,
): ValidationCaseListResponse {
  const data = readNestedData(value);

  if (!isObject(data)) {
    throw new Error(
      "Invalid validation case list response",
    );
  }

  const items = Array.isArray(data.items)
    ? (data.items as ValidationCase[])
    : [];

  return {
    items,
    count:
      typeof data.count === "number"
        ? data.count
        : items.length,
    next_cursor: parseCursor(data.next_cursor),
  };
}

function parseGetResponse(
  value: unknown,
): ValidationCaseGetResponse {
  const data = readNestedData(value);

  if (
    !isObject(data) ||
    !isObject(data.item)
  ) {
    throw new Error(
      "Invalid validation case get response",
    );
  }

  return {
    item: data.item as ValidationCase,
  };
}

function parseGenerationDomain(
  value: unknown,
): ValidationGenerationDomain {
  if (
    value === "quality" ||
    value === "performance" ||
    value === "all"
  ) {
    return value;
  }

  return "all";
}

function parseGenerationResponse(
  value: unknown,
): ValidationGenerationResponse {
  const data = readNestedData(value);

  if (!isObject(data)) {
    throw new Error(
      "Invalid validation generation response",
    );
  }

  return {
    ok: data.ok === true,
    domain: parseGenerationDomain(data.domain),
    plant: readString(data.plant),
    created: readNumber(data.created),
    skipped_existing: readNumber(data.skipped_existing),
    total_candidates: readNumber(data.total_candidates),
    quality_candidates:
      typeof data.quality_candidates === "number"
        ? data.quality_candidates
        : undefined,
    performance_candidates:
      typeof data.performance_candidates === "number"
        ? data.performance_candidates
        : undefined,
  };
}

function readErrorMessage(
  error: unknown,
  fallback: string,
): string {
  if (typeof error === "string" && error.trim()) {
    return error;
  }

  if (
    isObject(error) &&
    typeof error.message === "string" &&
    error.message.trim()
  ) {
    return error.message;
  }

  return fallback;
}

export function createValidationCasesAdapter(
  tenantId: string,
): ValidationCasesAdapter {
  async function resolveActor(): Promise<string> {
    const currentUser =
      await getCurrentUser();

    const actor =
      currentUser?.currentEmail ??
      currentUser?.userProfile?.email ??
      currentUser?.context?.sessionUser?.email;

    if (!actor) {
      throw new Error(
        "Unable to resolve current user",
      );
    }

    return actor;
  }

  return {
    async listCases(
      limit: number,
      cursor?: ValidationCursor,
    ): Promise<ValidationCaseListResponse> {
      const actor =
        await resolveActor();

      const result =
        await runAxCruAction({
          tenant: tenantId,
          actor,
          body: {
            agent: "control_tower",
            entity: "validation_case",
            action: "list",
            payload: {
              limit,
              ...(cursor ? { cursor } : {}),
            },
          },
        });

      if (!result.ok) {
        throw new Error(
          readErrorMessage(
            result.error,
            "Unable to load validation cases",
          ),
        );
      }

      return parseListResponse(result);
    },

    async getCase(
      caseId: string,
    ): Promise<ValidationCaseGetResponse> {
      const actor =
        await resolveActor();

      const result =
        await runAxCruAction({
          tenant: tenantId,
          actor,
          body: {
            agent: "control_tower",
            entity: "validation_case",
            action: "get",
            payload: {
              case_id: caseId,
            },
          },
        });

      if (!result.ok) {
        throw new Error(
          readErrorMessage(
            result.error,
            "Unable to load validation case",
          ),
        );
      }

      return parseGetResponse(result);
    },

    async updateCase(
      caseId: string,
      updates: ValidationCaseUpdate,
    ): Promise<void> {
      const actor =
        await resolveActor();

      const result =
        await runAxCruAction({
          tenant: tenantId,
          actor,
          body: {
            agent: "control_tower",
            entity: "validation_case",
            action: "upsert",
            payload: {
              case_id: caseId,
              updates,
            },
          },
        });

      if (!result.ok) {
        throw new Error(
          readErrorMessage(
            result.error,
            "Unable to update validation case",
          ),
        );
      }
    },

    async generateMissingCases(
      domain: ValidationGenerationDomain = "all",
      plant?: string,
    ): Promise<ValidationGenerationResponse> {
      const actor =
        await resolveActor();

      const result =
        await runAxCruAction({
          tenant: tenantId,
          actor,
          body: {
            agent: "control_tower",
            entity: "validation_generation",
            action: "run",
            payload: {
              domain,
              limit: 1000,
              ...(plant ? { plant } : {}),
            },
          },
        });

      if (!result.ok) {
        throw new Error(
          readErrorMessage(
            result.error,
            "Unable to generate validation cases",
          ),
        );
      }

      return parseGenerationResponse(result);
    },
  };
}