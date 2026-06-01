"use client";

import { useState } from "react";

import CruDocumentPreviewDrawer from "@/components/shared/cruDocuments/CruDocumentPreviewDrawer";
import type { CruUploadedDocument } from "@/lib/cruDocuments/types";

import {
  formatFinanceDate,
  formatFinanceRaw,
} from "../selectors";

type Props = {
  documents: CruUploadedDocument[];
  t: (key: string) => string;
};

export default function FinanceDocumentsPanel({
  documents,
  t,
}: Props) {
  const [previewDoc, setPreviewDoc] =
    useState<CruUploadedDocument | null>(null);

  return (
    <div>
      <div className="mb-2 text-xs text-slate-500">
        {t("finance.documents.previewEnabled")}
      </div>

      {documents.length === 0 ? (
        <div className="text-sm text-slate-500">
          {t("finance.documents.noDocuments")}
        </div>
      ) : (
        <div className="space-y-2">
          {documents.map((doc, index) => {
            const documentKey =
              doc.s3_key || doc.filename || String(index);

            const isSelected =
              previewDoc &&
              (previewDoc.s3_key || previewDoc.filename) ===
                documentKey;

            return (
              <button
                key={`${documentKey}-${index}`}
                type="button"
                onClick={() => setPreviewDoc(doc)}
                className={[
                  "w-full rounded-2xl border p-3 text-left transition",
                  isSelected
                    ? "border-blue-500 bg-blue-50"
                    : "border-slate-100 hover:border-blue-200 hover:bg-blue-50/40",
                ].join(" ")}
              >
                <div className="text-sm font-semibold text-slate-900">
                  {doc.filename || "-"}
                </div>

                <div className="mt-1 text-xs text-slate-500">
                  {formatFinanceRaw(doc.document_type)} ·{" "}
                  {doc.content_type || "-"}
                </div>

                <div className="mt-1 text-xs text-slate-400">
                  {doc.uploaded_by || "-"} ·{" "}
                  {formatFinanceDate(doc.uploaded_at)}
                </div>
              </button>
            );
          })}
        </div>
      )}

      <CruDocumentPreviewDrawer
        open={previewDoc !== null}
        document={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />
    </div>
  );
}