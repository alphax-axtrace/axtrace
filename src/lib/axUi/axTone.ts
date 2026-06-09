export type AxTone =
  | "info"
  | "success"
  | "warning"
  | "danger"
  | "neutral";

export function mapLegacyTone(
  tone: string,
): AxTone {
  switch (tone) {
    case "blue":
      return "info";

    case "green":
      return "success";

    case "amber":
    case "orange":
      return "warning";

    case "red":
      return "danger";

    case "slate":
    default:
      return "neutral";
  }
}