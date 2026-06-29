const finance = {
  title: "Finance Operations",
  subtitle: "Review AP invoices, approvals, documents, and payment status.",

  searchPlaceholder: "Search invoice, vendor, payee, department",

  invoice: "Invoice",
  invoices: "Invoices",

  filters: {
    allStatuses: "All statuses",
    allStages: "All stages",
    allCurrencies: "All currencies",
    allEntities: "All entities",
    allDepartments: "All departments",
  },

  sections: {
    actions: "Actions",
    details: "Invoice Details",
    workflow: "Workflow",
    documents: "Documents",
    timeline: "Approval Timeline",
    createFields: "Invoice Fields",
    invoiceBasics: "Invoice Basics",
    datesAndAmounts: "Dates & Amounts",
    accounting: "Accounting",
    notes: "Notes",
  },
  create: {
    title: "New AP Invoice",
    subtitle: "Create a draft invoice and attach supporting documents.",
    saveDraft: "Save Draft",
    savingDraft: "Saving draft...",
    requiredError: "Please complete all required fields.",
  },
  fields: {
    invoiceRef: "Invoice Ref",
    invoiceNumber: "Invoice Number",
    vendor: "Vendor",
    payee: "Payee",
    status: "Status",
    currentStage: "Current Stage",
    amount: "Amount",
    currency: "Currency",
    dueDate: "Due Date",
    plannedPaymentDate: "Planned Payment Date",
    billingDate: "Billing Date",
    department: "Department",
    group: "Group",
    accountCode: "Account Code",
    accountCategory: "Account Category",
    costCategory: "Cost Category",
    description: "Description",
    createdBy: "Created By",
    updatedBy: "Updated By",
    submittedAt: "Submitted At",
    updatedAt: "Updated At",
    entity: "Entity",
    subtotal: "Subtotal",
    tax: "Tax",
    totalAmount: "Total Amount",
    gstClaimable: "GST Claimable",
    project: "Project",
    itemisationMode: "Itemisation Mode",
    taxAmount: "Tax Amount",
  },

  itemisation: {
    simple: "Simple Invoice",
    multiLine: "Multi Line Invoice",
    multiLineEnabled:
      "Multi-line itemisation enabled. Line entry table will appear here.",
    lineItems: "Line Items",
    description: "Description",
    category: "Category",
    department: "Department",
    amount: "Amount",
  },

  actions: {
    submit: "Submit",
    approve: "Approve",
    reject: "Reject",
    clarify: "Clarify",
    mark_paid: "Mark Paid",
    noActions: "No actions available for your role.",
  },

  status: {
    DRAFT: "Draft",
    APPROVED: "Approved",
    PAID: "Paid",
    REJECTED: "Rejected",
    CLARIFICATION_REQUIRED: "Clarification Required",
    PENDING_HOD: "Pending HOD",
    PENDING_EXECUTIVE: "Pending Executive",
    PENDING_COMMITTEE_CALL: "Pending Committee Call",
    PENDING_FINANCE_REVIEW: "Pending Finance Review",
    PENDING_FINANCE_AUTHORISATION: "Pending Finance Authorisation",
    unknown: "Unknown",
  },

  documents: {
    upload: "Upload Documents",
    noDocuments: "No documents.",
    previewEnabled: "Click a document to preview it.",
  },

  timeline: {
    noEvents: "No approval events.",
  },

  empty: {
    noInvoices: "No invoices found.",
    selectInvoice: "Select an invoice.",
  },
  processing: "Processing request...",
  loadingPreview: "Loading preview...",

  uploadInvoiceDocuments: "Upload invoice documents",

  uploadInvoiceDocumentsHelp:
    "Drag and drop files here, or select them manually.",

  workflowStages: {
    DRAFT: "Draft",
    HOD: "HOD Approval",
    EXECUTIVE: "Executive Approval",
    COMMITTEE_CALL: "Committee Call",
    FINANCE_REVIEW: "Finance Review",
    FINANCE_AUTHORISATION: "Finance Authorisation",
    PAID: "Paid",
  },

  validation: {
    invoiceDocumentRequired: "Invoice document required",

    invoiceDocumentRequiredHelp:
      "Upload the invoice document before submitting this invoice.",

    missingRequiredDocuments: "Missing required documents",

    uploadRequiredDocuments:
      "Please upload all required documents before submission.",
    requiredBeforeSubmission: "Required before submission",
  },
};

export default finance;
