/** =====================================================================
 *  Chart types (Backward compatible)
 *  - Existing BarChartSpec continues to work unchanged
 *  - Asset Agent can send richer data + new chart/table specs
 *  ===================================================================== */

export type ChartDatum = {
  label: string;
  value: number;
};

/** ✅ Asset/enterprise-friendly datum (optional fields only) */
export type ChartDatumEx = ChartDatum & {
  id?: string;                // e.g. assetId, sku, customerId
  group?: string;             // e.g. "Singapore", "Malaysia", "Thailand"
  series?: string;            // e.g. "Warranty Expiring", "Out of Warranty"
  colorKey?: string;          // semantic only; renderer may ignore
  severity?: "low" | "med" | "high";
  href?: string;              // deep-link to asset / evidence
  meta?: Record<string, unknown>;
};

/** ✅ Optional metadata base (safe, doesn’t break old charts) */
export type ChartBaseSpec = {
  id?: string;
  type: string;               // discriminant
  title: string;
  subtitle?: string;
  unit?: string;              // "%", "SGD", "days"
  source?: string;            // "Demo dataset", "ERP", etc.
  notes?: string;
};

/**
 * ✅ Backward compatible Bar chart
 * - keeps original required fields
 * - allows Asset richer datapoints too
 */
export type BarChartSpec = ChartBaseSpec & {
  type: "bar";
  xKey: "label";
  yKey: "value";
  data: ChartDatum[] | ChartDatumEx[];

  /** Asset add-ons (optional) */
  seriesKey?: "series";       // if present, you can group bars by series
  groupKey?: "group";         // if present, you can group by country/site
  stacked?: boolean;          // renderer may ignore if unsupported
};

/** ✅ Simple line chart (optional) */
export type LineChartSpec = ChartBaseSpec & {
  type: "line";
  xKey: "label";
  yKey: "value";
  data: ChartDatum[] | ChartDatumEx[];
};

/** ✅ Donut (optional) */
export type DonutDatum = {
  label: string;
  value: number;
  href?: string;
  meta?: Record<string, unknown>;
};

export type DonutChartSpec = ChartBaseSpec & {
  type: "donut";
  data: DonutDatum[];
};

/**
 * ✅ Table spec (VERY useful for Asset Agent demos)
 * - Lets you show “Top 10 assets expiring warranty” etc.
 */
export type TableColumn = {
  key: string;         // e.g. "asset", "customer", "country", "expiry"
  label: string;       // display label
  align?: "left" | "right" | "center";
  width?: number;      // px (optional)
};

export type TableRow = {
  id?: string;
  href?: string;
  severity?: "low" | "med" | "high";
  [k: string]: unknown; // values by column key
};

export type TableSpec = ChartBaseSpec & {
  type: "table";
  columns: TableColumn[];
  rows: TableRow[];
};

/** ✅ Main union */
export type ChartSpec = BarChartSpec | LineChartSpec | DonutChartSpec | TableSpec;

