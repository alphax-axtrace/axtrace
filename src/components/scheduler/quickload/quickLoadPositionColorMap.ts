/* ======================================================================
src/components/scheduler/quickload/quickLoadPositionColorMap.ts

====================================================================== */
export type PositionColorConfig = {
  bg: string;
  text: string;
};

export const QUICK_LOAD_POSITION_COLOR_MAP: Record<
  string,
  PositionColorConfig
> = {
  // ============================================================
  // WORK
  // ============================================================

  "FULLTIMER SCHEDULING": {
    bg: "#3f9442",
    text: "text-white",
  },

  "OVERTIME": {
    bg: "#43a047",
    text: "text-white",
  },

  // ============================================================
  // OFF
  // ============================================================

  "FT - OFF DAY": {
    bg: "#9bb2ab",
    text: "text-slate-800",
  },

  OFF: {
    bg: "#9bb2ab",
    text: "text-slate-800",
  },

  "OFF DAY": {
    bg: "#9bb2ab",
    text: "text-slate-800",
  },

  // ============================================================
  // ANNUAL LEAVE
  // ============================================================

  "FT - AL - PAID ANNUAL LEAVE": {
    bg: "#6358d3",
    text: "text-white",
  },

  "FT-AL- HALF DAY PAID ANNUAL LEAVE": {
    bg: "#a88fdb",
    text: "text-white",
  },

  // ============================================================
  // MEDICAL LEAVE
  // ============================================================

  "FT - ML - PAID MEDICAL LEAVE": {
    bg: "#9b59b6",
    text: "text-white",
  },

  "FT - ML - HALF DAY PAID MEDICAL LEAVE": {
    bg: "#14b8a6",
    text: "text-white",
  },

  // ============================================================
  // NO PAY LEAVE
  // ============================================================

  "FT - NO PAY LEAVE ( DEDUCT SALARY )": {
    bg: "#ef6666",
    text: "text-white",
  },

  "FT - NO PAY MC ( DEDUCT SALARY )": {
    bg: "#f09090",
    text: "text-white",
  },

  // ============================================================
  // CHILDCARE
  // ============================================================

  "PAID CHILDCARE LEAVE": {
    bg: "#12c4a7",
    text: "text-white",
  },

  "PAID CHILDCARE LEAVE (HALF DAY)": {
    bg: "#8b6557",
    text: "text-white",
  },

  // ============================================================
  // STANDBY / AVAILABILITY
  // ============================================================

  SCHOOL: {
    bg: "#4556bd",
    text: "text-white",
  },

  STANDBY: {
    bg: "#6655d9",
    text: "text-white",
  },

  "IHM - STANDBY": {
    bg: "#6655d9",
    text: "text-white",
  },

  "NEED HELP": {
    bg: "#f28c48",
    text: "text-white",
  },

  UNAVAILABLE: {
    bg: "#ef5a5a",
    text: "text-white",
  },

  // ============================================================
  // TRAINING / FIRST DAY
  // ============================================================

  TRAINING: {
    bg: "#9b8f86",
    text: "text-white",
  },

  "FT - FIRST DAY": {
    bg: "#c19a5b",
    text: "text-white",
  },

  "LAST WORKING DAY WITH COMPANY": {
    bg: "#4253c5",
    text: "text-white",
  },

  // ============================================================
  // OPERATIONS
  // ============================================================

  COMPLAINTS: {
    bg: "#f28c48",
    text: "text-white",
  },

  "LAST MIN ISSUES": {
    bg: "#f28c48",
    text: "text-white",
  },

  "DOCTOR APPOINTMENT": {
    bg: "#b7aea3",
    text: "text-slate-800",
  },

  MOSQUE: {
    bg: "#3c7892",
    text: "text-white",
  },

  "UNIFORM & SHOE STATUS": {
    bg: "#2dc84a",
    text: "text-white",
  },

  MISC: {
    bg: "#c97800",
    text: "text-white",
  },

  // ============================================================
  // SPECIAL LEAVE
  // ============================================================

  "COMPASSIONATE LEAVE": {
    bg: "#ec9494",
    text: "text-white",
  },

  // ============================================================
  // OUTLET / SPECIAL
  // ============================================================

  "SUSHI EXPRESS": {
    bg: "#a68b6b",
    text: "text-white",
  },

  "PH OIL": {
    bg: "#65bfe3",
    text: "text-white",
  },
};