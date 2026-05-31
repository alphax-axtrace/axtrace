"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/LanguageProvider";
import CruDocumentPreview from "./CruDocumentPreview";
import { getDocumentPreviewUrl } from "@/lib/cruDocuments/getDocumentPreviewUrl";

type DocumentLike = {
  filename?: string | null;
  content_type?: string | null;
  s3_bucket?: string | null;
  s3_key?: string | null;
};

type Props = {
  open: boolean;
  document: DocumentLike | null;
  onClose: () => void;
};

export default function CruDocumentPreviewDrawer({
  open,
  document,
  onClose,
}: Props) {
  const { t } = useI18n();

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const tx = (key: string, fallback: string) => {
    const value = t(key);
    return value && value !== key ? value : fallback;
  };

  useEffect(() => {
    if (!open || !document) return;

    let alive = true;

    async function load() {
      setLoading(true);
      setError("");
      setPreviewUrl(null);

      try {
        if (!document?.s3_bucket || !document?.s3_key) {
          throw new Error(
            tx(
              "cruDocuments.missingDocumentReference",
              "Missing document reference."
            )
          );
        }

const result = await getDocumentPreviewUrl({
  s3_bucket: document.s3_bucket,
  s3_key: document.s3_key,
  content_type: document.content_type || "application/octet-stream",
});

if (alive) {
  setPreviewUrl(result.preview_url);
}
      } catch (e) {
        if (alive) {
          setError(
            e instanceof Error
              ? e.message
              : tx("cruDocuments.failedToLoadPreview", "Failed to load preview.")
          );
        }
      } finally {
        if (alive) setLoading(false);
      }
    }

    void load();

    return () => {
      alive = false;
    };
  }, [open, document]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        aria-label={tx("common.close", "Close")}
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
      />

      <div className="absolute right-0 top-0 h-full w-[92vw] max-w-3xl overflow-y-auto rounded-l-2xl border-l border-slate-200 bg-white">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-900">
              {tx("cruDocuments.documentPreview", "Document Preview")}
            </div>
            <div className="truncate text-xs text-slate-500">
              {document?.filename || tx("cruDocuments.document", "Document")}
            </div>
          </div>

          <button
            type="button"
            className="rounded-lg border border-slate-300 px-3 py-1 text-sm font-semibold"
            onClick={onClose}
          >
            {tx("common.close", "Close")}
          </button>
        </div>

        <div className="p-4">
          {loading ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-500">
              {tx("cruDocuments.loadingPreview", "Loading preview...")}
            </div>
          ) : error ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
              {error}
            </div>
          ) : (
            <CruDocumentPreview
              filename={document?.filename}
              contentType={document?.content_type}
              previewUrl={previewUrl}
              height={680}
            />
          )}
        </div>
      </div>
    </div>
  );
}