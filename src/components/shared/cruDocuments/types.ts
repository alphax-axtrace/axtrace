/* ======================================================================
   src/components/shared/cruDocuments/types.ts
   ====================================================================== */

export type CruDocumentInput = {
  filename: string;
  document_type: string;
  content_type: string;

  business_document_type?: string;

  uploaded_at?: string;
  uploaded_by?: string;

  s3_bucket?: string;
  s3_key?: string;
};

export type CruSelectedDocument = {
  id: string;

  file?: File;

  filename: string;
  document_type: string;
  content_type: string;

  business_document_type?: string;

  size_bytes: number;

  s3_bucket?: string;
  s3_key?: string;

  uploaded_at?: string;
  uploaded_by?: string;
};