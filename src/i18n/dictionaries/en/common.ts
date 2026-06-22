/* ======================================================================
   src/i18n/dictionaries/en/common.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-23
   - ADD: core UI actions (save, cancel, search, etc.)
   - KEEP: backward compatibility with existing keys

   2026-03-23 (update)
   - ADD: interaction mode labels (conversational, operational)
   - ADD: status labels (ready, loading)
   - ADD: helper text (guidedDialogue)
   - ADD: chat/system labels (thinking, jumpToLatest)

   2026-03-23 (final)
   - ADD: interactionMode (header + dropdown)
   - ADD: structuredExecution (operational description)
   - ADD: mode (mobile label)
   - RESULT: fully aligned with Sidebar + ChatPanel + InteractionModeSwitch

   2026-03-23 (fix)
   - FIX: remove duplicated keys
   - KEEP: same key names used by current MVP
   - KEEP: no logic impact, dictionary-only cleanup

   2026-03-24
   - KEEP: parity with zh-CN/common.ts
   - KEEP: reusable UI labels centralized here
   - NOTE: restored after accidental overwrite by zh-CN version

   2026-03-26 (scheduler board alignment)
   - KEEP: shared pagination / navigation keys used by SchedulerWeeklyBoard
   - KEEP: generic wording for previous / next to support board paging
   - RESULT: compatible with Claims + Scheduler shared UI
   ====================================================================== */

const common = {
  /* ===== CORE ACTIONS ===== */
  language: "Language",
  save: "Save",
  cancel: "Cancel",
  close: "Close",
  open: "Open",
  loading: "Loading...",
  settings: "Settings",
  search: "Search",
  available: "Available",
  reload: "Reload",
  confirm: "Confirm",
  notify: "Notify",
  generate: "Generate",
  publish: "Publish",
  run: "Run",
  back: "Back",
  next: "Next",
  prev: "Previous",
  edit: "Edit",
  update: "Update",
  delete: "Delete",
  add: "Add",

  /* ===== STATUS ===== */
  ready: "Ready",
  thinking: "Thinking...",
  saving: "Saving...",
  copied: "Copied",

  /* ===== MODE ===== */
  conversational: "Conversational",
  operational: "Operational",

  /* ===== MODE (UI LABELS) ===== */
  interactionMode: "Interaction Mode",
  structuredExecution: "Structured execution + governance",
  mode: "Mode",

  /* ===== DESCRIPTIVE TEXT ===== */
  guidedDialogue: "Guided dialogue for insights",

  /* ===== CHAT / PANEL ===== */
  jumpToLatest: "Jump to latest",
  tip: "Tip",
  appLabel: "App",
  newLabel: "new",
  noAnswerReturned: "No answer returned.",
  errorOccurred: "Error occurred.",
  assetInsight: "Asset Insight",
  confidence: "Confidence",
  copyJson: "Copy JSON",
  keyFindings: "Key findings",
  recommendedActions: "Recommended actions",
  copyMessage: "Copy message",
  copy: "Copy",
  executeTaskPlaceholder: "Execute task…",
  sendHelperText: "Enter to send • Shift+Enter newline • ↑ recalls last task",

  /* ===== COMPOSER ===== */
  collapse: "Collapse",
  expand: "Expand",
  executing: "Executing…",
  running: "Running",
  runningSelected: "Running selected prompt…",
  runPinnedTask: "Run pinned task",
  unpin: "Unpin",
  unpinTask: "Unpin task",
  rerunTask: "Re-run task",
  pin: "Pin",
  pinTask: "Pin task",
  sharedTasksHint:
    "Shared tasks • tap to run • Pin keeps one task always visible • ↑ recalls",
  send: "Send",

  /* ===== INSPECTOR / PAGING ===== */
  showMore: "Show more",
  showing: "Showing",
  showLessReset: "Show less (reset)",
  updating: "Updating…",
  page: "Page",
  total: "Total",
  of: "of",

  /* ===== GENERIC META ===== */
  by: "By",

  cruDocuments: {
    attachments: "Documents",

    attachmentsHelp: "Attach invoice files before saving the draft.",

    addFiles: "Add files",

    dropzoneTitle: "Choose documents",

    dropzoneHelp:
      "Select multiple files and preview them while filling the form.",

    preview: "Preview",

    previewPanel: "Preview",

    noDocumentSelected: "No document selected",

    selectDocumentToPreview: "Select a document to preview it here.",
    document: "Document",
    open: "Open",
    openDocument: "Open Document",
    previewUnavailable: "Preview unavailable.",
    pdfPreviewUnavailable: "PDF preview unavailable.",
    previewNotSupported: "Preview not supported",
    loadingPreview: "Loading preview...",

    uploadInvoiceDocuments: "Upload invoice documents",

    uploadInvoiceDocumentsHelp:
      "Drag and drop files here, or select them manually.",
  },
  select: "Select",
  expandAll: "Expand all",
  collapseAll: "Collapse all",
  /* ===== AXQUEUE (SHARED UI MODULE) ===== */
  axQueue: {
    reviewQueueTitle: "AI Review Queue",
    filtersTitle: "Filters",

    expandAll: "Expand all",
    collapseAll: "Collapse all",
    clearAll: "Clear all",
    statsTitle: "Stats",
    filters: {
      intentAll: "Intent: All",
      outletAll: "Outlet: All",
      workerAll: "Worker: All",
      sourceAll: "Source: All",
    },

    type: {
      finance: "Finance",
      ops: "Operations",
      control: "Control Tower",
      system: "System",
    },

    status: {
      open: "Open",
      pending: "In Review",
      resolved: "Resolved",
    },

    empty: "No items in queue.",
    clearFilters: "Clear filters",
    activeFilters: "Active filters",
  },

  sortBy: "Sort By",

  sortNewest: "Newest First",
  sortOldest: "Oldest First",
  sortRecentlyUpdated: "Recently Updated",

  sortPriority: "Priority",
  sortStatus: "Status",

  sortAmount: "Amount",
  sortDueDate: "Due Date",
  sortStage: "Stage",
};

export default common;
