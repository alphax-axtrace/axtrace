import type {
  ValidationCase,
  ValidationSeverity,
  ValidationStatus,
} from "@/lib/controlTower/types";

import type { AxQueueStat } from "@/components/shared/ui/axQueue/types";

import type { AxQueueInboxItem } from "@/components/shared/ui/axQueue/state/types";

type TFunction = (key: string) => string;

type SeverityCountKey = "critical" | "high" | "medium" | "low";

const severityWeight: Record<ValidationSeverity, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

function toAxQueueStatus(status: ValidationStatus): AxQueueInboxItem["status"] {
  if (status === "in_review") {
    return "pending";
  }

  if (status === "resolved" || status === "closed") {
    return "resolved";
  }

  return "open";
}

function countBySeverity(
  cases: ValidationCase[],
  severity: SeverityCountKey,
): number {
  return cases.filter((item) => item.severity === severity).length;
}

function countByStatus(
  cases: ValidationCase[],
  status: ValidationStatus,
): number {
  return cases.filter((item) => item.status === status).length;
}
function issueTypeLabel(item: ValidationCase, t: TFunction): string {
  const issueType = item.issue_type.trim();

  if (!issueType) {
    return item.case_id;
  }

  const key = `controlTower.validationQueue.issueType.${issueType}`;

  const translated = t(key);

  return translated === key ? issueType : translated;
}
function formatTitle(item: ValidationCase): string {
  const issueType = item.issue_type.trim();

  if (issueType) {
    return issueType;
  }

  return item.case_id;
}
function readEvidenceText(item: ValidationCase, keys: string[]): string {
  for (const key of keys) {
    const value = item.evidence_snapshot[key];

    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }

    if (typeof value === "number" && Number.isFinite(value)) {
      return String(value);
    }
  }

  return "";
}

function labelValue(label: string, value: string): string {
  return value ? `${label}: ${value}` : "";
}
function getTimestampValue(value: string): number {
  const time = new Date(value).getTime();

  return Number.isFinite(time) ? time : 0;
}

function sortValidationCases(cases: ValidationCase[]): ValidationCase[] {
  return [...cases].sort((a, b) => {
    const severityDiff =
      severityWeight[b.severity] - severityWeight[a.severity];

    if (severityDiff !== 0) {
      return severityDiff;
    }

    return getTimestampValue(b.updated_at) - getTimestampValue(a.updated_at);
  });
}

export function toAxQueueStats(
  cases: ValidationCase[],
  t: TFunction,
): AxQueueStat[] {
  return [
    {
      key: "all",
      label: t("controlTower.validationQueue.stats.all"),
      value: cases.length,
      tone: "info",
      active: true,
    },
    {
      key: "open",
      label: t("controlTower.validationQueue.stats.open"),
      value: countByStatus(cases, "open"),
      tone: "warning",
    },
    {
      key: "in_review",
      label: t("controlTower.validationQueue.stats.inReview"),
      value: countByStatus(cases, "in_review"),
      tone: "info",
    },
    {
      key: "resolved",
      label: t("controlTower.validationQueue.stats.resolved"),
      value: countByStatus(cases, "resolved"),
      tone: "success",
      reviewed: true,
    },
    {
      key: "critical",
      label: t("controlTower.validationQueue.stats.critical"),
      value: countBySeverity(cases, "critical"),
      tone: "danger",
    },
    {
      key: "high",
      label: t("controlTower.validationQueue.stats.high"),
      value: countBySeverity(cases, "high"),
      tone: "warning",
    },
    {
      key: "medium",
      label: t("controlTower.validationQueue.stats.medium"),
      value: countBySeverity(cases, "medium"),
      tone: "warning",
    },
    {
      key: "low",
      label: t("controlTower.validationQueue.stats.low"),
      value: countBySeverity(cases, "low"),
      tone: "success",
    },
  ];
}

export function toAxQueueInboxItems(
  cases: ValidationCase[],
  t: TFunction,
): AxQueueInboxItem[] {
  return sortValidationCases(cases).map((item) => {
    const moCode = readEvidenceText(item, ["mo_code"]);
    const productCode = readEvidenceText(item, ["mitem_code"]);
    const productName = readEvidenceText(item, ["mitem_name"]);

    const workCenter = readEvidenceText(item, [
      "mes_workcenter_code",
      "work_center_code",
    ]);

    const process = readEvidenceText(item, [
      "mes_process_code",
      "mes_process_name",
    ]);

    const actualOutputQty = readEvidenceText(item, ["actual_output_qty"]);
    const runtimeHours = readEvidenceText(item, ["runtime_hours"]);
    const standardUph = readEvidenceText(item, ["standard_output_per_hour"]);

    const contextLine = [
      item.plant,
      t(`controlTower.validationQueue.domain.${item.domain}`),
      t(`controlTower.validationQueue.severity.${item.severity}`),
    ]
      .filter((value) => value.trim().length > 0)
      .join(" • ");

    return {
      id: item.case_id,
      title: issueTypeLabel(item, t),
      subtitle: [
        labelValue(t("controlTower.validationQueue.fields.mo"), moCode),
      ]
        .filter(Boolean)
        .join(" • "),
      metaLines: [
        labelValue(
          t("controlTower.validationQueue.fields.product"),
          productName || productCode,
        ),

        [
          labelValue(
            t("controlTower.validationQueue.fields.workCenter"),
            workCenter,
          ),
          labelValue(t("controlTower.validationQueue.fields.process"), process),
        ]
          .filter(Boolean)
          .join(" • "),

        [
          labelValue(
            t("controlTower.validationQueue.fields.output"),
            actualOutputQty,
          ),
          labelValue(
            t("controlTower.validationQueue.fields.runtime"),
            runtimeHours,
          ),
          labelValue(t("controlTower.validationQueue.fields.uph"), standardUph),
        ]
          .filter(Boolean)
          .join(" • "),

        contextLine,
      ].filter((line) => line.trim().length > 0),
      type: "control",
      status: toAxQueueStatus(item.status),
    };
  });
}
