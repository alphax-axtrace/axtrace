"use client";

/* ======================================================================
   src/components/shared/cruDocuments/CruDocumentCreatePanel.tsx
   ====================================================================== */

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useI18n } from "@/i18n/LanguageProvider";

import {
  formatDocumentSize,
  mapFilesToSelectedDocuments,
  mergeSelectedDocuments,
} from "./documentHelpers";
import CruDocumentPreview from "./CruDocumentPreview";

import type { CruSelectedDocument } from "./types";

type Props = {
  documents: CruSelectedDocument[];
  onChange: (
    documents: CruSelectedDocument[],
  ) => void;
  disabled?: boolean;
  title?: string;
  helpText?: string;
};

function resolveSelectedDocument(
  documents: CruSelectedDocument[],
  selectedId: string | null,
): CruSelectedDocument | null {
  if (documents.length === 0) {
    return null;
  }

  if (!selectedId) {
    return documents[0] ?? null;
  }

  return (
    documents.find((doc) => doc.id === selectedId) ??
    documents[0] ??
    null
  );
}

export default function CruDocumentCreatePanel({
  documents,
  onChange,
  disabled,
  title,
  helpText,
}: Props) {
  const { t } = useI18n();

  const inputRef =
    useRef<HTMLInputElement | null>(null);

  const [selectedId, setSelectedId] =
    useState<string | null>(null);

  const selectedDocument = useMemo(
    () =>
      resolveSelectedDocument(
        documents,
        selectedId,
      ),
    [documents, selectedId],
  );

const previewUrl = useMemo(() => {
  if (!selectedDocument?.file) {
    return null;
  }

  return URL.createObjectURL(
    selectedDocument.file,
  );
}, [selectedDocument]);

useEffect(() => {
  return () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
  };
}, [previewUrl]);

  function addFiles(
    fileList: FileList | null,
  ): void {
    if (!fileList || disabled) {
      return;
    }

    const incoming =
      mapFilesToSelectedDocuments(
        Array.from(fileList),
      );

    const nextDocuments =
      mergeSelectedDocuments(
        documents,
        incoming,
      );

    onChange(nextDocuments);

    if (incoming[0]) {
      setSelectedId(incoming[0].id);
    }

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  function removeFile(id: string): void {
    if (disabled) {
      return;
    }

    const selectedWasRemoved =
      selectedDocument?.id === id;

    const nextDocuments = documents.filter(
      (doc) => doc.id !== id,
    );

    onChange(nextDocuments);

    if (selectedWasRemoved) {
      setSelectedId(
        nextDocuments[0]?.id ?? null,
      );
    }
  }

  function selectDocument(id: string): void {
    setSelectedId(id);
  }

  return (
    <div className="grid gap-3 lg:grid-cols-[320px_minmax(0,1fr)]">
      <div className="rounded-2xl border border-slate-200 bg-white p-3">
        <input
          ref={inputRef}
          type="file"
          multiple
          disabled={disabled}
          className="hidden"
          onChange={(event) =>
            addFiles(event.target.files)
          }
        />

        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-900">
              {title ??
                t("cruDocuments.attachments")}
            </div>

            <div className="mt-1 text-xs text-slate-500">
              {helpText ??
                t("cruDocuments.attachmentsHelp")}
            </div>
          </div>

          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              inputRef.current?.click()
            }
            className="shrink-0 rounded-full bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            + {t("cruDocuments.addFiles")}
          </button>
        </div>

        {documents.length === 0 ? (
          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              inputRef.current?.click()
            }
            className="mt-3 flex min-h-[160px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <div className="text-sm font-semibold text-slate-700">
              {t("cruDocuments.dropzoneTitle")}
            </div>

            <div className="mt-1 max-w-[240px] text-xs text-slate-500">
              {t("cruDocuments.dropzoneHelp")}
            </div>
          </button>
        ) : (
          <div className="mt-3 space-y-2">
            {documents.map((doc) => {
              const active =
                doc.id === selectedDocument?.id;

              return (
                <div
                  key={doc.id}
                  className={[
                    "rounded-2xl border p-3 transition",
                    active
                      ? "border-blue-500 bg-blue-50"
                      : "border-slate-100 bg-slate-50 hover:border-blue-200",
                  ].join(" ")}
                >
                  <button
                    type="button"
                    onClick={() =>
                      selectDocument(doc.id)
                    }
                    className="block w-full text-left"
                  >
                    <div className="truncate text-sm font-semibold text-slate-900">
                      {doc.filename}
                    </div>

                    <div className="mt-1 text-xs text-slate-500">
                      {doc.document_type}
                      {" · "}
                      {doc.content_type}
                    </div>

                    <div className="mt-1 text-xs text-slate-400">
                      {formatDocumentSize(
                        doc.size_bytes,
                      )}
                    </div>
                  </button>

                  <div className="mt-2 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        selectDocument(doc.id)
                      }
                      className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
                    >
                      {t("cruDocuments.preview")}
                    </button>

                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() =>
                        removeFile(doc.id)
                      }
                      className="rounded-full px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {t("common.delete")}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="min-h-[520px] rounded-2xl border border-slate-200 bg-slate-50 p-3">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-900">
              {t("cruDocuments.previewPanel")}
            </div>

            <div className="mt-1 truncate text-xs text-slate-500">
              {selectedDocument?.filename ??
                t(
                  "cruDocuments.noDocumentSelected",
                )}
            </div>
          </div>

          {selectedDocument ? (
            <div className="shrink-0 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-slate-500 ring-1 ring-slate-200">
              {formatDocumentSize(
                selectedDocument.size_bytes,
              )}
            </div>
          ) : null}
        </div>

        {selectedDocument ? (
          <CruDocumentPreview
            filename={selectedDocument.filename}
            contentType={
              selectedDocument.content_type
            }
            previewUrl={previewUrl}
            height={680}
          />
        ) : (
          <div className="flex min-h-[440px] items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
            {t(
              "cruDocuments.selectDocumentToPreview",
            )}
          </div>
        )}
      </div>
    </div>
  );
}