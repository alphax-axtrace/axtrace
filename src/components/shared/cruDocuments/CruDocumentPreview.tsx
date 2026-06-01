"use client";

/* ======================================================================
   src/components/shared/cruDocuments/CruDocumentPreview.tsx
   ====================================================================== */

import { useMemo, useState } from "react";

import { useI18n } from "@/i18n/LanguageProvider";

type Props = {
  filename?: string | null;
  contentType?: string | null;
  previewUrl?: string | null;
  height?: number;
};

const MIN_ZOOM = 50;
const MAX_ZOOM = 200;
const ZOOM_STEP = 25;

function isPdf(
  contentType?: string | null,
  previewUrl?: string | null,
): boolean {
  const ct = String(contentType || "").toLowerCase();

  if (ct.includes("pdf")) {
    return true;
  }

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

function clampZoom(value: number): number {
  return Math.min(
    MAX_ZOOM,
    Math.max(MIN_ZOOM, value),
  );
}

export default function CruDocumentPreview({
  filename,
  contentType,
  previewUrl,
  height = 600,
}: Props) {
  const { t } = useI18n();

  const [zoom, setZoom] = useState(100);

  const isPdfPreview = useMemo(
    () => isPdf(contentType, previewUrl),
    [contentType, previewUrl],
  );

  const isImagePreview = useMemo(
    () => isImage(contentType),
    [contentType],
  );

  function zoomOut(): void {
    setZoom((current) =>
      clampZoom(current - ZOOM_STEP),
    );
  }

  function zoomIn(): void {
    setZoom((current) =>
      clampZoom(current + ZOOM_STEP),
    );
  }

  function resetZoom(): void {
    setZoom(100);
  }

  if (!previewUrl) {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-500">
        {t("common.cruDocuments.previewUnavailable")}
      </div>
    );
  }

  const showZoomControls =
    isPdfPreview || isImagePreview;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      {showZoomControls ? (
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2">
          <div className="min-w-0 truncate text-xs font-semibold text-slate-600">
            {filename ||
              t(
                "common.cruDocuments.document",
              )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={zoomOut}
              disabled={zoom <= MIN_ZOOM}
              className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              −
            </button>

            <button
              type="button"
              onClick={resetZoom}
              className="min-w-[54px] rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              {zoom}%
            </button>

            <button
              type="button"
              onClick={zoomIn}
              disabled={zoom >= MAX_ZOOM}
              className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              +
            </button>

            <a
              href={previewUrl}
              target="_blank"
              rel="noreferrer"
              className="ml-1 rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {t("common.cruDocuments.open")}
            </a>
          </div>
        </div>
      ) : null}

      {isPdfPreview ? (
        <div
          className="overflow-auto bg-slate-100"
          style={{ height }}
        >
          <div
            style={{
              width: `${zoom}%`,
              minWidth: "100%",
            }}
          >
            <object
              data={previewUrl}
              type="application/pdf"
              width="100%"
              height={height}
            >
              <div className="p-6 text-sm text-slate-500">
                {t(
                  "common.cruDocuments.pdfPreviewUnavailable",
                )}
              </div>
            </object>
          </div>
        </div>
      ) : null}

      {isImagePreview ? (
        <div
          className="overflow-auto bg-white"
          style={{
            maxHeight: height,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt={
              filename ||
              t(
                "common.cruDocuments.document",
              )
            }
            className="mx-auto block"
            style={{
              width: `${zoom}%`,
              minWidth:
                zoom > 100
                  ? `${zoom}%`
                  : "auto",
              maxWidth:
                zoom <= 100
                  ? "100%"
                  : "none",
              objectFit: "contain",
              background: "white",
            }}
          />
        </div>
      ) : null}

      {!isPdfPreview &&
      !isImagePreview ? (
        <div className="rounded-xl bg-slate-50 p-6">
          <div className="text-sm font-medium text-slate-900">
            {t(
              "common.cruDocuments.previewNotSupported",
            )}
          </div>

          <div className="mt-1 text-sm text-slate-500">
            {filename ||
              t(
                "common.cruDocuments.document",
              )}
          </div>

          <a
            href={previewUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium"
          >
            {t(
              "common.cruDocuments.openDocument",
            )}
          </a>
        </div>
      ) : null}
    </div>
  );
}