export function formatWorkingPackage(value: string): string {
  const normalized = value.trim();

  if (!normalized) {
    return "-";
  }

  const match = normalized.match(/^(\d+)_DAY$/);

  if (match) {
    return `${match[1]} Days`;
  }

  return normalized
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}