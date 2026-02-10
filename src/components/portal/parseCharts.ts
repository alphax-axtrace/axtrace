import { BarChartSpec, ChartDatum } from "./types";

function toNumberFromMoney(input: string): number {
  // "SGD 15,000" → 15000
  const cleaned = input.replace(/[^0-9.\-]/g, "");
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : 0;
}

function parseRows(rows: string[]): ChartDatum[] {
  const data: ChartDatum[] = [];

  for (const row of rows) {
    const parts = row
      .split(/\s{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);

    if (parts.length < 2) continue;

    const label = parts[0];
    const rawValue = parts[1];

    const value =
      rawValue.toUpperCase().includes("SGD")
        ? toNumberFromMoney(rawValue)
        : Number(rawValue.replace(/,/g, ""));

    if (!label || !Number.isFinite(value)) continue;

    data.push({ label, value });
  }

  return data;
}

export function extractChartsFromAnswer(answer: string): BarChartSpec[] {
  const lines = answer.split(/\r?\n/);

  const knownTitles = new Set<string>([
    "AR Aging Distribution (Invoice Count)",
    "Amount at Risk by Aging Bucket (OPEN)",
    "Top 10 Customer Exposure (OPEN Outstanding)",
  ]);

  const charts: BarChartSpec[] = [];

  for (let i = 0; i < lines.length; i++) {
    const title = lines[i]?.trim();
    if (!title || !knownTitles.has(title)) continue;

    const rows: string[] = [];
    i++;

    // skip headers / blanks
    while (i < lines.length && lines[i].trim() === "") i++;
    i++; // header line
    while (i < lines.length && lines[i].trim() === "") i++;

    while (i < lines.length && lines[i].trim() !== "") {
      rows.push(lines[i]);
      i++;
    }

    const data = parseRows(rows);
    if (!data.length) continue;

    charts.push({
      type: "bar",
      title,
      xKey: "label",
      yKey: "value",
      data,
    });
  }

  return charts;
}
