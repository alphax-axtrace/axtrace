import type { LabelPlacement } from "./types";

export const LABEL_PLACEMENTS: Record<string, LabelPlacement> = {
  Ningbo: { dx: 10, dy: -50, width: 100 },
  Wuxi: { dx: 8, dy: 10, width: 84 },
  Hefei: { dx: 20, dy: -8, width: 84 },
  Chongqing: { dx: 10, dy: -8, width: 98 },
  Chonburi: { dx: -12, dy: 16, width: 90 },
  Johor: { dx: 6, dy: 18, width: 96, issueOnMobile: true },
  "Hai Phong": { dx: 16, dy: -2, width: 108, issueOnMobile: true },
};

export function shouldShowPlantLabel(
  plantName: string,
  isMobile: boolean,
  isDesktop: boolean
): boolean {
  if (isMobile) {
    return plantName === "Johor" || plantName === "Hai Phong";
  }

  if (isDesktop) {
    return (
      plantName === "Johor" ||
      plantName === "Hai Phong" ||
      plantName === "Chonburi"
    );
  }

  return plantName === "Johor" || plantName === "Hai Phong";
}