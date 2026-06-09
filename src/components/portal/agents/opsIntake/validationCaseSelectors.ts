import type {
  ValidationCase,
  ValidationDomain,
  ValidationSeverity,
  ValidationStatus,
} from "@/lib/controlTower/types";

export type ValidationCaseFilters = {
  plant: string;
  domain: "all" | ValidationDomain;
  status: "all" | ValidationStatus;
  issueType: string;
};

export type ValidationQueueCounts = {
  total: number;
  byDomain: Record<ValidationDomain, number>;
  byStatus: Record<ValidationStatus, number>;
  bySeverity: Record<ValidationSeverity, number>;
};

export const DEFAULT_VALIDATION_FILTERS: ValidationCaseFilters = {
  plant: "all",
  domain: "all",
  status: "all",
  issueType: "all",
};

export function getValidationQueueCounts(
  cases: ValidationCase[],
): ValidationQueueCounts {
  return cases.reduce<ValidationQueueCounts>(
    (acc, item) => {
      acc.total += 1;
      acc.byDomain[item.domain] += 1;
      acc.byStatus[item.status] += 1;
      acc.bySeverity[item.severity] += 1;

      return acc;
    },
    {
      total: 0,
      byDomain: {
        quality: 0,
        performance: 0,
      },
      byStatus: {
        open: 0,
        in_review: 0,
        resolved: 0,
        rejected: 0,
      },
      bySeverity: {
        low: 0,
        medium: 0,
        high: 0,
        critical: 0,
      },
    },
  );
}

export function getValidationPlants(
  cases: ValidationCase[],
): string[] {
  return Array.from(
    new Set(
      cases
        .map((item) => item.plant)
        .filter((value) => value.trim().length > 0),
    ),
  ).sort();
}

export function getValidationIssueTypes(
  cases: ValidationCase[],
): string[] {
  return Array.from(
    new Set(
      cases
        .map((item) => item.issue_type)
        .filter((value) => value.trim().length > 0),
    ),
  ).sort();
}

export function filterValidationCases(
  cases: ValidationCase[],
  filters: ValidationCaseFilters,
): ValidationCase[] {
  return cases.filter((item) => {
    if (
      filters.plant !== "all" &&
      item.plant !== filters.plant
    ) {
      return false;
    }

    if (
      filters.domain !== "all" &&
      item.domain !== filters.domain
    ) {
      return false;
    }

    if (
      filters.status !== "all" &&
      item.status !== filters.status
    ) {
      return false;
    }

    if (
      filters.issueType !== "all" &&
      item.issue_type !== filters.issueType
    ) {
      return false;
    }

    return true;
  });
}

export function sortValidationCases(
  cases: ValidationCase[],
): ValidationCase[] {
  const severityRank: Record<ValidationSeverity, number> = {
    critical: 0,
    high: 1,
    medium: 2,
    low: 3,
  };

  const statusRank: Record<ValidationStatus, number> = {
    open: 0,
    in_review: 1,
    rejected: 2,
    resolved: 3,
  };

  return [...cases].sort((a, b) => {
    const statusDiff =
      statusRank[a.status] - statusRank[b.status];

    if (statusDiff !== 0) {
      return statusDiff;
    }

    const severityDiff =
      severityRank[a.severity] - severityRank[b.severity];

    if (severityDiff !== 0) {
      return severityDiff;
    }

    return b.updated_at.localeCompare(a.updated_at);
  });
}