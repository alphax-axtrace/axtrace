export type FinanceDepartmentOption = {
  department: string;
  group: string;
  owner?: string;
};

export const DEFAULT_FINANCE_DEPARTMENTS: FinanceDepartmentOption[] = [
  { department: "Management", group: "General & Administrative", owner: "COO" },
  { department: "Sales & Pre-Sales", group: "Sales & Marketing", owner: "Chris Chan" },
  { department: "DSC", group: "DSC", owner: "Goh Ai Ping / Yu Chean Fei" },
  { department: "Marketing", group: "Sales & Marketing", owner: "Chris Chan" },
  { department: "Business Operation", group: "Sales & Marketing", owner: "Lucca Lam" },
  { department: "HR", group: "General & Administrative", owner: "Rosemary" },
  { department: "Finance", group: "General & Administrative", owner: "Cathfrine Low" },
  { department: "R&D - Team W", group: "Research & Development" },
  { department: "R&D - Team D", group: "Research & Development", owner: "Danny" },
  { department: "R&D - China", group: "Research & Development" },
  { department: "R&D - DSC", group: "Research & Development", owner: "Goh Ai Ping / Yu Chean Fei" },
  { department: "R&D - Team P", group: "Research & Development" },
  { department: "General", group: "General & Administrative", owner: "COO" },
  { department: "IT", group: "General & Administrative", owner: "Rosemary" },
  { department: "Others", group: "Others" },
];