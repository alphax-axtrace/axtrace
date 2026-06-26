export function formatWorkingPackage(
  value: string,
  t: (key: string, params?: Record<string, string | number>) => string,
): string {
  const normalized = value.trim();

  if (!normalized) {
    return "-";
  }

  const match = normalized.match(/^(\d+)_DAY$/);

  if (match) {
    return t("payroll.common.workingPackage.days", {
      count: Number(match[1]),
    });
  }

  return normalized
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function getValidationIssueContent(issue: string): {
    titleKey: string;
    descriptionKey: string;
} {
    switch (issue) {
        case "PACKAGE_MISSING":
            return {
                titleKey: "payroll.validation.packageMissing.title",
                descriptionKey: "payroll.validation.packageMissing.description",
            };

        case "PAY_TYPE_MISSING":
            return {
                titleKey: "payroll.validation.payTypeMissing.title",
                descriptionKey: "payroll.validation.payTypeMissing.description",
            };

        case "MONTHLY_SALARY_MISSING":
            return {
                titleKey: "payroll.validation.monthlySalaryMissing.title",
                descriptionKey: "payroll.validation.monthlySalaryMissing.description",
            };

        case "HOURLY_RATE_MISSING":
            return {
                titleKey: "payroll.validation.hourlyRateMissing.title",
                descriptionKey: "payroll.validation.hourlyRateMissing.description",
            };

        case "WORKING_PACKAGE_MISSING":
            return {
                titleKey: "payroll.validation.workingPackageMissing.title",
                descriptionKey: "payroll.validation.workingPackageMissing.description",
            };

        default:
            return {
                titleKey: "payroll.validation.unknownIssue.title",
                descriptionKey: "payroll.validation.unknownIssue.description",
            };
    }
}

