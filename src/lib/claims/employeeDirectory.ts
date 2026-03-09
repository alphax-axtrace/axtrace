// src/lib/claims/employeeDirectory.ts

export type EmployeeDirectoryEntry = {
  employeeId: string;
  employeeName: string;
};

const EMPLOYEE_DIRECTORY: Record<string, EmployeeDirectoryEntry> = {
  "whatsapp:+6585861022": {
    employeeId: "E001",
    employeeName: "MG",
  },
  "whatsapp:+6591234567": {
    employeeId: "E002",
    employeeName: "Bob Lim",
  },
};

function normPhone(v?: string | null): string {
  return String(v ?? "").trim().toLowerCase();
}

export function resolveEmployeeByPhone(
  phone?: string | null
): EmployeeDirectoryEntry | null {
  const key = normPhone(phone);
  if (!key) return null;
  return EMPLOYEE_DIRECTORY[key] ?? null;
}