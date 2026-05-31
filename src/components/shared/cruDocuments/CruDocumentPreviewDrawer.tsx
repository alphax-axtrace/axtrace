"use client";

import { useEffect, useState } from "react";

import AxDrawer from "@/components/shared/ui/AxDrawer";
import { useI18n } from "@/i18n/LanguageProvider";
import { getDocumentPreviewUrl } from "@/lib/cruDocuments/getDocumentPreviewUrl";

import CruDocumentPreview from "./CruDocumentPreview";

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

  const [previewUrl, setPreviewUrl] =
    useState<string | null>(null);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const tx = (
    key: string,
    fallback: string,
  ): string => {
    const value = t(key);

    return value && value !== key
      ? value
      : fallback;
  };

  const missingDocumentReferenceMessage =
    tx(
      "cruDocuments.missingDocumentReference",
      "Missing document reference.",
    );

  const failedToLoadPreviewMessage =
    tx(
      "cruDocuments.failedToLoadPreview",
      "Failed to load preview.",
    );

  useEffect(() => {
    if (!open || !document) {
      return;
    }

    let alive = true;

    async function load() {
      setLoading(true);
      setError("");
      setPreviewUrl(null);

      try {
        if (
          !document?.s3_bucket ||
          !document?.s3_key
        ) {
          throw new Error(
            missingDocumentReferenceMessage,
          );
        }

        const result =
          await getDocumentPreviewUrl({
            s3_bucket: document.s3_bucket,
            s3_key: document.s3_key,
            content_type:
              document.content_type ||
              "application/octet-stream",
          });

        if (alive) {
          setPreviewUrl(
            result.preview_url,
          );
        }
      } catch (e) {
        if (alive) {
          setError(
            e instanceof Error
              ? e.message
              : failedToLoadPreviewMessage,
          );
        }
      } finally {
        if (alive) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      alive = false;
    };
  }, [
    open,
    document,
    missingDocumentReferenceMessage,
    failedToLoadPreviewMessage,
  ]);

  return (
    <AxDrawer
      open={open}
      title={tx(
        "cruDocuments.documentPreview",
        "Document Preview",
      )}
      subtitle={
        document?.filename ||
        tx(
          "cruDocuments.document",
          "Document",
        )
      }
      closeLabel={tx(
        "common.close",
        "Close",
      )}
      onClose={onClose}
    >
      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-500">
          {tx(
            "cruDocuments.loadingPreview",
            "Loading preview...",
          )}
        </div>
      ) : error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          {error}
        </div>
      ) : (
        <CruDocumentPreview
          filename={
            document?.filename
          }
          contentType={
            document?.content_type
          }
          previewUrl={previewUrl}
          height={680}
        />
      )}
    </AxDrawer>
  );
}