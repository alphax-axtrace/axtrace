"use client";

/* ======================================================================
   src/lib/cruDocuments/getDocumentPreviewUrl.ts
   ====================================================================== */

import { getCurrentUser } from "@/lib/auth/getCurrentUser";

type AxCruError =
  | string
  | {
      code?: string;
      message?: string;
    };

type AxCruPreviewResponse = {
  ok: boolean;
  request_id?: string;
  data?: unknown;
  error?: AxCruError;
  status?: number;
};

type DocumentPreviewCruData = {
  ok?: boolean;
  preview_url?: string;
  expires_in?: number;
};

export type GetDocumentPreviewUrlInput = {
  s3_bucket: string;
  s3_key: string;
  content_type?: string | null;
};

export type GetDocumentPreviewUrlResult = {
  preview_url: string;
  expires_in?: number;
};

function normalize(
  value?: string | null,
): string {
  return String(value || "").trim();
}

function resolveCruRunUrl(): string {
  const apiBase = normalize(
    process.env.NEXT_PUBLIC_AXTRACE_API_BASE,
  ).replace(/\/+$/, "");

  if (!apiBase) {
    return "/api/ax-cru/run";
  }

  return `${apiBase}/cru/run`;
}

function resolveErrorMessage(
  error: unknown,
): string {
  if (typeof error === "string") {
    return error;
  }

  if (
    error &&
    typeof error === "object" &&
    "message" in error
  ) {
    const message = (
      error as {
        message?: unknown;
      }
    ).message;

    if (
      typeof message === "string"
    ) {
      return message;
    }
  }

  return "DOCUMENT_PREVIEW_FAILED";
}

function parsePreviewData(
  data: unknown,
): GetDocumentPreviewUrlResult {
  if (
    !data ||
    typeof data !== "object"
  ) {
    throw new Error(
      "DOCUMENT_PREVIEW_INVALID_RESPONSE",
    );
  }

  const candidate =
    data as DocumentPreviewCruData;

  if (
    candidate.ok === false
  ) {
    throw new Error(
      "DOCUMENT_PREVIEW_FAILED",
    );
  }

  if (
    typeof candidate.preview_url !==
      "string" ||
    !candidate.preview_url.trim()
  ) {
    throw new Error(
      "DOCUMENT_PREVIEW_MISSING_URL",
    );
  }

  return {
    preview_url:
      candidate.preview_url,
    expires_in:
      typeof candidate.expires_in ===
      "number"
        ? candidate.expires_in
        : undefined,
  };
}

export async function getDocumentPreviewUrl({
  s3_bucket,
  s3_key,
  content_type,
}: GetDocumentPreviewUrlInput): Promise<GetDocumentPreviewUrlResult> {
  const safeBucket =
    normalize(s3_bucket);

  const safeKey =
    normalize(s3_key);

  const safeContentType =
    normalize(content_type) ||
    "application/octet-stream";

  if (!safeBucket) {
    throw new Error(
      "DOCUMENT_PREVIEW_MISSING_BUCKET",
    );
  }

  if (!safeKey) {
    throw new Error(
      "DOCUMENT_PREVIEW_MISSING_KEY",
    );
  }

  const currentUser =
    await getCurrentUser();

  const tenant =
    normalize(
      currentUser?.context
        ?.resolvedTenantId ??
        currentUser?.authorization
          ?.resolvedTenantId ??
        currentUser?.userProfile
          ?.tenantId,
    );

  const actor =
    normalize(
      currentUser?.currentEmail ??
        currentUser?.context
          ?.sessionUser?.email ??
        currentUser?.userProfile
          ?.email,
    );

  if (!tenant) {
    throw new Error(
      "DOCUMENT_PREVIEW_MISSING_TENANT",
    );
  }

  if (!actor) {
    throw new Error(
      "DOCUMENT_PREVIEW_MISSING_ACTOR",
    );
  }

  const response =
    await fetch(
      resolveCruRunUrl(),
      {
        method: "POST",
        headers: {
          "Content-Type":
            "application/json",
          "x-ax-tenant":
            tenant,
          "x-ax-user":
            actor,
        },
        cache: "no-store",
        body: JSON.stringify({
          agent: "document",
          entity: "file",
          action:
            "get_preview_url",
          payload: {
            input: {
              s3_bucket:
                safeBucket,
              s3_key:
                safeKey,
              content_type:
                safeContentType,
            },
          },
        }),
      },
    );

  let result: AxCruPreviewResponse;

  try {
    result =
      (await response.json()) as AxCruPreviewResponse;
  } catch {
    throw new Error(
      "DOCUMENT_PREVIEW_INVALID_RESPONSE",
    );
  }

  if (
    !response.ok ||
    !result.ok
  ) {
    throw new Error(
      resolveErrorMessage(
        result.error,
      ),
    );
  }

  return parsePreviewData(
    result.data,
  );
}