// src/components/scheduler/quickload/quickLoadPositionColorMap.ts

export type PositionColorConfig = {
  bg: string;
  text: string;
};

export const QUICK_LOAD_POSITION_COLOR_MAP: Record<
  string,
  PositionColorConfig
> = {
  // 🟢 work
  "FULLTIMER SCHEDULING": { bg: "#3f9442", text: "text-white" },

  // 🟩 OFF
  "FT - OFF DAY": { bg: "#8fa9a0", text: "text-slate-800" },
  "OFF": { bg: "#8fa9a0", text: "text-slate-800" },
  "OFF DAY": { bg: "#8fa9a0", text: "text-slate-800" },

  // 🔵 availability / standby
  "SCHOOL": { bg: "#4b5fb3", text: "text-white" },
  "STANDBY": { bg: "#5b5bd6", text: "text-white" },
  "IHM - STANDBY": { bg: "#5b5bd6", text: "text-white" },

  // 🟠 needs action
  "NEED HELP": { bg: "#f28c48", text: "text-white" },

  // 🔴 unavailable
  "UNAVAILABLE": { bg: "#ef5a5a", text: "text-white" },

  // 🟫 outlet / ops
  "SUSHI EXPRESS": { bg: "#a68b6b", text: "text-white" },
  "TRAINING": { bg: "#9b8f86", text: "text-white" },

  // 🟣 leave
  "FT - AL - PAID ANNUAL LEAVE": { bg: "#6f63c6", text: "text-white" },
  "FT - ML - PAID MEDICAL LEAVE": { bg: "#9b59b6", text: "text-white" },

  // 🔴 critical
  "FT - NO PAY LEAVE ( DEDUCT SALARY )": {
    bg: "#ef5a5a",
    text: "text-white",
  },

  // 🟠 issues
  "COMPLAINTS": { bg: "#f28c48", text: "text-white" },
  "LAST MIN ISSUES": { bg: "#f28c48", text: "text-white" },

  // 🟡 first day
  "FT - FIRST DAY": { bg: "#c89b5b", text: "text-slate-800" },

  // 🟢 misc
  "OVERTIME": { bg: "#3fa34d", text: "text-white" },

  // 🟢 teal
  "FT - ML - HALF DAY PAID MEDICAL LEAVE": {
    bg: "#14b8a6",
    text: "text-white",
  },

  // 🔵 misc
  "LAST WORKING DAY WITH COMPANY": {
    bg: "#4a67c2",
    text: "text-white",
  },
  "PH OIL": { bg: "#5aa7c7", text: "text-slate-800" },
};