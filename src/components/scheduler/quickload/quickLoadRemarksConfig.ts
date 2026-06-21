export type QuickLoadRemarkOption = {
  value: string;
  label: string;
  color?: string;
};
const REMARK_OPTIONS: Record<string, QuickLoadRemarkOption[]> = {
  infinix: [
    {
      value: "COMPASSIONATE LEAVE",
      label: "COMPASSIONATE LEAVE",
      color: "#ec9494",
    },
    {
      value: "DOCTOR APPOINTMENT",
      label: "DOCTOR APPOINTMENT",
      color: "#b7aea3",
    },
    {
      value: "LAST WORKING DAY WITH COMPANY",
      label: "LAST WORKING DAY WITH COMPANY",
      color: "#4253c5",
    },
    { value: "MISC", label: "MISC", color: "#c97800" },
    { value: "MOSQUE", label: "MOSQUE", color: "#3c7892" },
    { value: "OT", label: "OT", color: "#43a047" },
    { value: "PH OIL", label: "PH OIL", color: "#65bfe3" },
    { value: "SCHOOL", label: "SCHOOL", color: "#4556bd" },
    { value: "STANDBY", label: "STANDBY", color: "#6655d9" },
    { value: "TRAINING", label: "TRAINING", color: "#9b8f86" },
    { value: "1st Day as PT", label: "1st Day as PT" },
    { value: "1st Day as TWP", label: "1st Day as TWP" },
    { value: "1st Day Opening", label: "1st Day Opening" },
    {
      value: "1st Day serving this job site",
      label: "1st Day serving this job site",
    },
    { value: "1st Day Work", label: "1st Day Work" },
    { value: "2nd person", label: "2nd person" },
    { value: "AD-HOC", label: "AD-HOC" },
    { value: "Back from leave", label: "Back from leave" },

    {
      value: "CANNOT BE LATE. BE EARLY!! MGR Cannot accept late!",
      label: "CANNOT BE LATE. BE EARLY!! MGR Cannot accept late!",
    },
    { value: "Change Offday", label: "Change Offday" },
    { value: "Church", label: "Church" },
    { value: "CNY", label: "CNY" },
    { value: "CNY EVE", label: "CNY EVE" },
    { value: "CNY OFF", label: "CNY OFF" },
    { value: "CO TRIP", label: "CO TRIP" },
    { value: "COACHING", label: "COACHING" },
    { value: "COVER LVL 1", label: "COVER LVL 1" },
    { value: "D & D", label: "D & D" },
    { value: "EXAM", label: "EXAM" },
    { value: "FIRST DAY WORKING", label: "FIRST DAY WORKING" },
    { value: "FULL SHIFT WORK", label: "FULL SHIFT WORK" },
    { value: "GOT MC", label: "GOT MC" },
    { value: "HALF DAY OT", label: "HALF DAY OT" },
    { value: "HOLIDAY OT", label: "HOLIDAY OT" },
    { value: "HOME TRIP", label: "HOME TRIP" },
    { value: "Hospital medical Appt", label: "Hospital medical Appt" },
    { value: "LAST DAY", label: "LAST DAY" },
    { value: "LAST DAY AS PART TIMER", label: "LAST DAY AS PART TIMER" },
    { value: "NEW CONTRACT", label: "NEW CONTRACT" },
    { value: "NO PAY LEAVE", label: "NO PAY LEAVE" },
    { value: "NO PAY MC", label: "NO PAY MC" },
    { value: "NO SHOW", label: "NO SHOW" },
    { value: "NPL", label: "NPL" },
    { value: "Off IL", label: "Off IL" },
    { value: "Offday IL", label: "Offday IL" },
    { value: "OFFDAYWORK - OT", label: "OFFDAYWORK - OT" },
    { value: "ON LONG MEDICAL LEAVE", label: "ON LONG MEDICAL LEAVE" },
    { value: "Own Staff Covering", label: "Own Staff Covering" },
    { value: "PH", label: "PH" },
    { value: "PH EVE", label: "PH EVE" },
    { value: "PH OFF", label: "PH OFF" },
    { value: "PH OPEN", label: "PH OPEN" },
    { value: "PM SHIFT", label: "PM SHIFT" },
    { value: "REM_TO_CHARGE", label: "REM_TO_CHARGE" },
    { value: "Rest. Closed", label: "Rest. Closed" },
    { value: "REST. OPEN MONDAY PH", label: "REST. OPEN MONDAY PH" },
    { value: "Return to Singapore", label: "Return to Singapore" },
    { value: "SALARY PAID", label: "SALARY PAID" },
    { value: "SICK", label: "SICK" },
    { value: "SICK, PH OFF", label: "SICK, PH OFF" },
    { value: "SICK, NO MC", label: "SICK, NO MC" },
    { value: "Start Leave.", label: "Start Leave." },
    { value: "Start Work", label: "Start Work" },
    { value: "Weekly Off", label: "Weekly Off" },
    { value: "WICA", label: "WICA" },
    { value: "Worked on Dayoff", label: "Worked on Dayoff" },
  ],
};

export function getQuickLoadRemarkOptions(
  tenantId: string,
): QuickLoadRemarkOption[] {
  return REMARK_OPTIONS[tenantId] ?? [];
}

function normalizeRemarkKey(value: string | undefined): string {
  return (value ?? "").trim().toUpperCase();
}

function isFirstRemarkOnlyTenant(tenantId: string): boolean {
  return normalizeRemarkKey(tenantId) === "INFINIX";
}

function getFirstRemarkValue(value: string | undefined): string {
  return (value ?? "").split(",")[0]?.trim() ?? "";
}

export function getQuickLoadFirstRemarkValue(
  value: string | undefined,
): string {
  return getFirstRemarkValue(value);
}

export function getQuickLoadRemarkColor(
  tenantId: string,
  value: string | undefined,
): string | null {
  const sourceValue = isFirstRemarkOnlyTenant(tenantId)
    ? getFirstRemarkValue(value)
    : value;

  const remarkKey = normalizeRemarkKey(sourceValue);

  if (!remarkKey) {
    return null;
  }

  const option = getQuickLoadRemarkOptions(tenantId).find(
    (item) => normalizeRemarkKey(item.value) === remarkKey,
  );

  return option?.color ?? null;
}
