import type { QuickLoadShift } from "./types";
import { getQuickLoadPayRateColor } from "./quickLoadPayRateConfig";
import { getQuickLoadRemarkColor } from "./quickLoadRemarksConfig";
import { QUICK_LOAD_POSITION_COLOR_MAP } from "./quickLoadPositionColorMap";

export type QuickLoadShiftColorConfig = {
  bg: string;
  text: string;
};

const DEFAULT_ASSIGNED_COLOR: QuickLoadShiftColorConfig = {
  bg: "#3f9442",
  text: "#ffffff",
};

const DEFAULT_OFF_COLOR: QuickLoadShiftColorConfig = {
  bg: "#8fa9a0",
  text: "#ffffff",
};

const DEFAULT_MISC_COLOR: QuickLoadShiftColorConfig = {
  bg: "#2563eb",
  text: "#ffffff",
};

function normalize(value?: string): string {
  return (value || "").trim().toUpperCase();
}

function toInlineColor(
  config: QuickLoadShiftColorConfig,
): QuickLoadShiftColorConfig {
  return {
    bg: config.bg,
    text: "#ffffff",
  };
}

function hasPositionStatusColor(
  shift: QuickLoadShift,
): QuickLoadShiftColorConfig | null {
  const shiftKey = normalize(shift.shift);
  const outletKey = normalize(shift.outletName);
  const remarksKey = normalize(shift.remarks);
  const combinedKey = `${shiftKey} ${outletKey} ${remarksKey}`;

  if (shift.isOff || combinedKey.includes("OFF")) {
    return toInlineColor(
      QUICK_LOAD_POSITION_COLOR_MAP.OFF ?? DEFAULT_OFF_COLOR,
    );
  }

  if (combinedKey.includes("STANDBY")) {
    return toInlineColor(
      QUICK_LOAD_POSITION_COLOR_MAP.STANDBY ?? DEFAULT_ASSIGNED_COLOR,
    );
  }

  if (combinedKey.includes("SCHOOL")) {
    return toInlineColor(
      QUICK_LOAD_POSITION_COLOR_MAP.SCHOOL ?? DEFAULT_ASSIGNED_COLOR,
    );
  }

  if (combinedKey.includes("TRAINING")) {
    return toInlineColor(
      QUICK_LOAD_POSITION_COLOR_MAP.TRAINING ?? DEFAULT_ASSIGNED_COLOR,
    );
  }

  if (combinedKey.includes("DISCIPLINE")) {
    return { bg: "#ef4444", text: "#ffffff" };
  }

  const positionColor =
    QUICK_LOAD_POSITION_COLOR_MAP[shiftKey] ??
    QUICK_LOAD_POSITION_COLOR_MAP[outletKey] ??
    QUICK_LOAD_POSITION_COLOR_MAP[remarksKey];

  return positionColor
    ? {
        bg: positionColor.bg,
        text: "#ffffff",
      }
    : null;
}

export function getQuickLoadShiftColorConfig(input: {
  tenantId: string;
  shift: QuickLoadShift;
}): QuickLoadShiftColorConfig {
  const remarkColor = getQuickLoadRemarkColor(
    input.tenantId,
    input.shift.remarks,
  );

  if (remarkColor) {
    return {
      bg: remarkColor,
      text: "#ffffff",
    };
  }

  const payRateColor = getQuickLoadPayRateColor(
    input.tenantId,
    input.shift.payRate,
  );

  if (payRateColor) {
    return {
      bg: payRateColor,
      text: "#ffffff",
    };
  }

  const positionStatusColor = hasPositionStatusColor(input.shift);

  if (positionStatusColor) {
    return positionStatusColor;
  }

  return normalize(input.shift.workerId) === "MISC_CREW"
    ? DEFAULT_MISC_COLOR
    : DEFAULT_ASSIGNED_COLOR;
}
