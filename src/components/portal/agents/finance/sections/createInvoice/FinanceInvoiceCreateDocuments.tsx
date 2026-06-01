"use client";
import { useI18n } from "@/i18n/LanguageProvider";
import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  formatDocumentSize,
  mapFilesToSelectedDocuments,
  mergeSelectedDocuments,
} from "@/components/shared/cruDocuments/documentHelpers";

import type { CruSelectedDocument } from "@/components/shared/cruDocuments/types";

type Props = {
  documents: CruSelectedDocument[];
  selectedDocumentId: string | null;
  saving: boolean;
  onChange: (
    documents: CruSelectedDocument[],
  ) => void;
  onSelectDocument: (
    documentId: string | null,
  ) => void;
};

export default function FinanceInvoiceCreateDocuments({
  documents,
  selectedDocumentId,
  saving,
  onChange,
  onSelectDocument,
}: Props) {

const { t } = useI18n();
  const inputRef =
    useRef<HTMLInputElement | null>(null);

  const [open, setOpen] = useState(true);

  useEffect(() => {
    if (
      documents.length > 0 &&
      !selectedDocumentId
    ) {
      onSelectDocument(documents[0].id);
    }

    if (
      selectedDocumentId &&
      !documents.some(
        (document) =>
          document.id === selectedDocumentId,
      )
    ) {
      onSelectDocument(
        documents[0]?.id ?? null,
      );
    }
  }, [
    documents,
    selectedDocumentId,
    onSelectDocument,
  ]);

  function addFiles(
    fileList: FileList | null,
  ): void {
    if (!fileList || saving) {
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
      onSelectDocument(incoming[0].id);
      setOpen(true);
    }

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  function removeDocument(
    documentId: string,
  ): void {
    if (saving) {
      return;
    }

    const nextDocuments =
      documents.filter(
        (document) =>
          document.id !== documentId,
      );

    onChange(nextDocuments);

    if (documentId === selectedDocumentId) {
      onSelectDocument(
        nextDocuments[0]?.id ?? null,
      );
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white">
      <input
        ref={inputRef}
        type="file"
        multiple
        disabled={saving}
        className="hidden"
        onChange={(event) =>
          addFiles(event.target.files)
        }
      />

      <div className="flex items-start justify-between gap-3 px-4 py-3">
        <button
          type="button"
          onClick={() =>
            setOpen((current) => !current)
          }
          className="min-w-0 text-left"
        >
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-slate-900">
              {t("common.cruDocuments.attachments")}
            </span>

            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500">
              {documents.length}
            </span>
          </div>

          <div className="mt-1 text-xs text-slate-500">
            {t("common.cruDocuments.attachmentsHelp")}
          </div>
        </button>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() =>
              inputRef.current?.click()
            }
            className="rounded-full bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            +{" "}
            {t("common.cruDocuments.addFiles")}
          </button>

          <button
            type="button"
            onClick={() =>
              setOpen((current) => !current)
            }
            className="rounded-full border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            aria-label={
              open ? "Collapse" : "Expand"
            }
          >
            {open ? "−" : "+"}
          </button>
        </div>
      </div>

      {open ? (
        <div className="border-t border-slate-100 px-4 py-3">
          {documents.length === 0 ? (
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                inputRef.current?.click()
              }
              className="flex min-h-[120px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <div className="text-sm font-semibold text-slate-700">
                {t("common.cruDocuments.dropzoneTitle")}
              </div>

              <div className="mt-1 max-w-[260px] text-xs text-slate-500">
                {t("common.cruDocuments.dropzoneHelp")}
              </div>
            </button>
          ) : (
            <div className="space-y-2">
              {documents.map((document) => {
                const selected =
                  document.id === selectedDocumentId;

                return (
                  <div
                    key={document.id}
                    className={[
                      "rounded-2xl border p-3 transition",
                      selected
                        ? "border-blue-500 bg-blue-50"
                        : "border-slate-100 bg-slate-50 hover:border-blue-200",
                    ].join(" ")}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onSelectDocument(
                          document.id,
                        )
                      }
                      className="block w-full text-left"
                    >
                      <div className="truncate text-sm font-semibold text-slate-900">
                        {document.filename}
                      </div>

                      <div className="mt-1 truncate text-xs text-slate-500">
                        {document.document_type}
                        {" · "}
                        {document.content_type}
                      </div>

                      <div className="mt-1 text-xs text-slate-400">
                        {formatDocumentSize(
                          document.size_bytes,
                        )}
                      </div>
                    </button>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onSelectDocument(
                            document.id,
                          )
                        }
                        className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
                      >
                        {t("common.cruDocuments.preview")}
                      </button>

                      <button
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          removeDocument(
                            document.id,
                          )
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
      ) : null}
    </section>
  );
}