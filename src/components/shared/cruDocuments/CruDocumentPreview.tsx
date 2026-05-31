"use client";

/* ======================================================================
   src/components/shared/cruDocuments/CruDocumentPreview.tsx
   ====================================================================== */

import { useI18n } from "@/i18n/LanguageProvider";

type Props = {
  filename?: string | null;
  contentType?: string | null;
  previewUrl?: string | null;
  height?: number;
};

function isPdf(
  contentType?: string | null,
  previewUrl?: string | null
): boolean {
  const ct = String(contentType || "").toLowerCase();
  if (ct.includes("pdf")) return true;

  const url = String(previewUrl || "").toLowerCase();
  return url.includes(".pdf");
}

function isImage(contentType?: string | null): boolean {
  const ct = String(contentType || "").toLowerCase();

  return (
    ct.startsWith("image/") ||
    ct.includes("png") ||
    ct.includes("jpg") ||
    ct.includes("jpeg") ||
    ct.includes("gif") ||
    ct.includes("webp")
  );
}

export default function CruDocumentPreview({
  filename,
  contentType,
  previewUrl,
  height = 600,
}: Props) {
  const { t } = useI18n();

  const tx = (key: string, fallback: string): string => {
    const value = t(key);
    return value && value !== key ? value : fallback;
  };

  if (!previewUrl) {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-500">
        {tx("cruDocuments.previewUnavailable", "Preview unavailable.")}
      </div>
    );
  }

  if (isPdf(contentType, previewUrl)) {
    return (
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <object
          data={previewUrl}
          type="application/pdf"
          width="100%"
          height={height}
        >
          <div className="p-6 text-sm text-slate-500">
            {tx(
              "cruDocuments.pdfPreviewUnavailable",
              "PDF preview unavailable."
            )}
          </div>
        </object>
      </div>
    );
  }

  if (isImage(contentType)) {
    return (
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <img
          src={previewUrl}
          alt={filename || tx("cruDocuments.document", "Document")}
          className="w-full"
          style={{
            maxHeight: height,
            objectFit: "contain",
            background: "white",
          }}
        />
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-6">
      <div className="text-sm font-medium text-slate-900">
        {tx("cruDocuments.previewNotSupported", "Preview not supported")}
      </div>

      <div className="mt-1 text-sm text-slate-500">
        {filename || tx("cruDocuments.document", "Document")}
      </div>

      <a
        href={previewUrl}
        target="_blank"
        rel="noreferrer"
        className="mt-4 inline-flex rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium"
      >
        {tx("cruDocuments.openDocument", "Open Document")}
      </a>
    </div>
  );
}