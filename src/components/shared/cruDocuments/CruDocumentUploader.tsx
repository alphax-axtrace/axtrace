"use client";

/* ======================================================================
   src/components/shared/cruDocuments/CruDocumentUploader.tsx
   ====================================================================== */

import { useRef } from "react";

import type { CruSelectedDocument } from "./types";

type Props = {
  documents: CruSelectedDocument[];
  onChange: (documents: CruSelectedDocument[]) => void;
  disabled?: boolean;
  t: (key: string) => string;
};

function buildId(file: File, index: number): string {
  return [
    file.name,
    file.size,
    file.lastModified,
    index,
  ].join("-");
}

function safeFileType(file: File): string {
  return file.type || "application/octet-stream";
}

function inferDocumentType(file: File): string {
  const contentType = safeFileType(file).toLowerCase();
  const name = file.name.toLowerCase();

  if (contentType.startsWith("image/")) {
    return "screenshot";
  }

  if (contentType === "application/pdf") {
    return "pdf";
  }

  if (
    name.endsWith(".log") ||
    name.endsWith(".txt")
  ) {
    return "log";
  }

  if (
    name.endsWith(".csv") ||
    name.endsWith(".xlsx") ||
    name.endsWith(".xls")
  ) {
    return "data";
  }

  return "attachment";
}

function formatSize(size: number): string {
  if (!Number.isFinite(size) || size <= 0) {
    return "0 KB";
  }

  if (size < 1024 * 1024) {
    return `${Math.ceil(size / 1024)} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function mapFiles(files: File[]): CruSelectedDocument[] {
  return files.map((file, index) => ({
    id: buildId(file, index),
    file,
    filename: file.name,
    document_type: inferDocumentType(file),
    content_type: safeFileType(file),
    size_bytes: file.size,
  }));
}

export default function CruDocumentUploader({
  documents,
  onChange,
  disabled,
  t,
}: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  function addFiles(fileList: FileList | null) {
    if (!fileList || disabled) {
      return;
    }

    const incoming = mapFiles(Array.from(fileList));
    const merged = new Map<string, CruSelectedDocument>();

    documents.forEach((doc) => {
      merged.set(doc.id, doc);
    });

    incoming.forEach((doc) => {
      merged.set(doc.id, doc);
    });

    onChange(Array.from(merged.values()));

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  function removeFile(id: string) {
    onChange(
      documents.filter((doc) => doc.id !== id),
    );
  }

  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-3">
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

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-sm font-bold text-slate-900">
            {t("supportHub.attachments")}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {t("supportHub.attachmentsHelp")}
          </div>
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="inline-flex h-9 items-center justify-center rounded-full bg-white px-4 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100 disabled:opacity-50"
        >
          + {t("supportHub.addFiles")}
        </button>
      </div>

      {documents.length > 0 ? (
        <div className="mt-3 space-y-2">
          {documents.map((doc) => (
            <div
              key={doc.id}
              className="flex items-center justify-between gap-3 rounded-xl bg-white px-3 py-2 ring-1 ring-slate-100"
            >
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-slate-800">
                  {doc.filename}
                </div>
                <div className="mt-0.5 text-xs text-slate-500">
                  {doc.document_type} · {doc.content_type} ·{" "}
                  {formatSize(doc.size_bytes)}
                </div>
              </div>

              <button
                type="button"
                disabled={disabled}
                onClick={() => removeFile(doc.id)}
                className="shrink-0 rounded-full px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
              >
                {t("common.delete")}
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}