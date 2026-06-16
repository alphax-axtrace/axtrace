export function getDateSortValue(value: string | undefined | null): number {
  if (!value) return 0;

  const parsed = new Date(value).getTime();

  return Number.isNaN(parsed) ? 0 : parsed;
}

export function compareDateDesc(
  left: string | undefined | null,
  right: string | undefined | null,
): number {
  return getDateSortValue(right) - getDateSortValue(left);
}

export function compareDateAsc(
  left: string | undefined | null,
  right: string | undefined | null,
): number {
  return getDateSortValue(left) - getDateSortValue(right);
}

export function compareRankAsc(leftRank: number, rightRank: number): number {
  return leftRank - rightRank;
}

export function compareRankDesc(leftRank: number, rightRank: number): number {
  return rightRank - leftRank;
}
