export function csvEscape(
  value: string | number | undefined | null
): string {
  const text =
    value === undefined || value === null
      ? ""
      : String(value);

  return `"${text.replaceAll('"', '""')}"`;
}

export function downloadCsvFile(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | undefined | null>>
): void {
  const csvRows = rows.map((row) =>
    row.map(csvEscape).join(",")
  );

  const csv = [headers.join(","), ...csvRows].join("\n");

  const blob = new Blob(["\uFEFF", csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);

  link.click();

  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}