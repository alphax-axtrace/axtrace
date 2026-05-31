/* ======================================================================
   src/lib/cruDocuments/types.ts
   ====================================================================== */

export type CruUploadedDocument = {
  filename: string;
  document_type: string;
  content_type: string;

  uploaded_at: string;
  uploaded_by?: string;

  s3_bucket: string;
  s3_key: string;

  size_bytes?: number;
};

export type UploadDocumentFileInput = {
  filename: string;
  content_type: string;
  content_base64: string;
};

export type UploadDocumentsInput = {
  targetAgent: string;
  targetEntity: string;
  targetEntityId: string;
  files: File[];
};

export type UploadDocumentsResult = {
  documents: CruUploadedDocument[];
  document_count: number;
};