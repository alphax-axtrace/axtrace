/* ======================================================================
   src/lib/cruDocuments/uploadDocuments.ts
   ====================================================================== */

import { getCurrentUser } from "@/lib/auth/getCurrentUser";

import { fileToBase64 } from "./fileToBase64";

import type {
  CruUploadedDocument,
  UploadDocumentFileInput,
  UploadDocumentsInput,
  UploadDocumentsResult,
} from "./types";

type AxCruError =
  | string
  | {
      code?: string;
      message?: string;
    };

type AxCruUploadResponse = {
  ok: boolean;
  request_id?: string;
  data?: unknown;
  error?: AxCruError;
  status?: number;
};

type DocumentUploadCruData = {
  ok?: boolean;
  documents?: CruUploadedDocument[];
  document_count?: number;
};

function normalize(value?: string | null): string {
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

function resolveErrorMessage(error: unknown): string {
  if (typeof error === "string") {
    return error;
  }

  if (
    error &&
    typeof error === "object" &&
    "message" in error
  ) {
    const message = (error as { message?: unknown }).message;

    if (typeof message === "string") {
      return message;
    }
  }

  return "DOCUMENT_UPLOAD_FAILED";
}

function isCruUploadedDocument(
  value: unknown,
): value is CruUploadedDocument {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate =
    value as Partial<CruUploadedDocument>;

  return (
    typeof candidate.filename === "string" &&
    typeof candidate.document_type === "string" &&
    typeof candidate.content_type === "string" &&
    typeof candidate.uploaded_at === "string" &&
    typeof candidate.s3_bucket === "string" &&
    typeof candidate.s3_key === "string"
  );
}

function parseUploadData(
  data: unknown,
): UploadDocumentsResult {
  if (!data || typeof data !== "object") {
    throw new Error(
      "DOCUMENT_UPLOAD_INVALID_RESPONSE",
    );
  }

  const candidate =
    data as DocumentUploadCruData;

  if (candidate.ok === false) {
    throw new Error(
      "DOCUMENT_UPLOAD_FAILED",
    );
  }

  const documents = Array.isArray(
    candidate.documents,
  )
    ? candidate.documents.filter(
        isCruUploadedDocument,
      )
    : [];

  return {
    documents,
    document_count:
      typeof candidate.document_count ===
      "number"
        ? candidate.document_count
        : documents.length,
  };
}

async function buildUploadFiles(
  files: File[],
): Promise<UploadDocumentFileInput[]> {
  const uploadFiles: UploadDocumentFileInput[] =
    [];

  for (const file of files) {
    uploadFiles.push({
      filename: file.name,
      content_type:
        file.type ||
        "application/octet-stream",
      content_base64:
        await fileToBase64(file),
    });
  }

  return uploadFiles;
}

export async function uploadDocuments({
  targetAgent,
  targetEntity,
  targetEntityId,
  files,
}: UploadDocumentsInput): Promise<UploadDocumentsResult> {
  const safeTargetAgent =
    normalize(targetAgent);

  const safeTargetEntity =
    normalize(targetEntity);

  const safeTargetEntityId =
    normalize(targetEntityId);

  if (!safeTargetAgent) {
    throw new Error(
      "DOCUMENT_UPLOAD_MISSING_TARGET_AGENT",
    );
  }

  if (!safeTargetEntity) {
    throw new Error(
      "DOCUMENT_UPLOAD_MISSING_TARGET_ENTITY",
    );
  }

  if (!safeTargetEntityId) {
    throw new Error(
      "DOCUMENT_UPLOAD_MISSING_TARGET_ENTITY_ID",
    );
  }

  if (
    !Array.isArray(files) ||
    files.length === 0
  ) {
    return {
      documents: [],
      document_count: 0,
    };
  }

  const currentUser =
    await getCurrentUser();

  const tenant =
    normalize(
      currentUser?.context?.resolvedTenantId ??
        currentUser?.authorization?.resolvedTenantId ??
        currentUser?.userProfile?.tenantId,
    );

  const actor =
    normalize(
      currentUser?.currentEmail ??
        currentUser?.context?.sessionUser?.email ??
        currentUser?.userProfile?.email,
    );

  if (!tenant) {
    throw new Error(
      "DOCUMENT_UPLOAD_MISSING_TENANT",
    );
  }

  if (!actor) {
    throw new Error(
      "DOCUMENT_UPLOAD_MISSING_ACTOR",
    );
  }

  const uploadFiles =
    await buildUploadFiles(files);

  const response = await fetch(
    resolveCruRunUrl(),
    {
      method: "POST",
      headers: {
        "Content-Type":
          "application/json",
        "x-ax-tenant": tenant,
        "x-ax-user": actor,
      },
      credentials: "same-origin",
      cache: "no-store",
      body: JSON.stringify({
        agent: "document",
        entity: "file",
        action: "upload",
        payload: {
          input: {
            target_agent:
              safeTargetAgent,
            target_entity:
              safeTargetEntity,
            target_entity_id:
              safeTargetEntityId,
            files: uploadFiles,
          },
        },
      }),
    },
  );

  let result: AxCruUploadResponse;

  try {
    result =
      (await response.json()) as AxCruUploadResponse;
  } catch {
    throw new Error(
      "DOCUMENT_UPLOAD_INVALID_RESPONSE",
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

  return parseUploadData(result.data);
}