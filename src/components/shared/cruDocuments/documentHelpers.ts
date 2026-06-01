import type { CruSelectedDocument } from "./types";

export function buildDocumentId(
  file: File,
  index: number,
): string {
  return [
    file.name,
    file.size,
    file.lastModified,
    index,
  ].join("-");
}

export function safeFileType(file: File): string {
  return file.type || "application/octet-stream";
}

export function inferDocumentType(file: File): string {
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

export function formatDocumentSize(
  size?: number | null,
): string {
  const value = Number(size || 0);

  if (!Number.isFinite(value) || value <= 0) {
    return "0 KB";
  }

  if (value < 1024 * 1024) {
    return `${Math.ceil(value / 1024)} KB`;
  }

  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

export function mapFilesToSelectedDocuments(
  files: File[],
): CruSelectedDocument[] {
  return files.map((file, index) => ({
    id: buildDocumentId(file, index),
    file,
    filename: file.name,
    document_type: inferDocumentType(file),
    content_type: safeFileType(file),
    size_bytes: file.size,
  }));
}

export function mergeSelectedDocuments(
  existing: CruSelectedDocument[],
  incoming: CruSelectedDocument[],
): CruSelectedDocument[] {
  const merged = new Map<string, CruSelectedDocument>();

  existing.forEach((doc) => {
    merged.set(doc.id, doc);
  });

  incoming.forEach((doc) => {
    merged.set(doc.id, doc);
  });

  return Array.from(merged.values());
}