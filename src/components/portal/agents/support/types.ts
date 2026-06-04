export type SupportTicketStatus =
  | "new"
  | "in_progress"
  | "waiting_requester"
  | "resolved"
  | "closed";

export type SupportTicketPriority =
  | "critical"
  | "high"
  | "medium"
  | "low";

export type SupportTicketType =
  | "issue"
  | "enhancement"
  | "wishlist"
  | "question";

export type SupportDocument = {
  filename?: string;
  document_type?: string;
  content_type?: string;
  uploaded_by?: string;
  uploaded_at?: string;
  s3_bucket?: string;
  s3_key?: string;
};

export type SupportTimelineEvent = {
  event_type?: string;
  summary?: string;
  actor?: string;
  event_time?: string;
};

export type SupportComment = {
  author?: string;
  author_email?: string;
  comment?: string;
  created_at?: string;
};

export type SupportTicketCompact = {
  ticket_ref: string;
  ticket_type: string;
  status: string;
  priority: string;
  location?: string;
  category?: string;
  title: string;
  requester_name?: string;
  requester_email?: string;
  raised_on_behalf?: boolean;
  submitted_by?: string;
  submitted_by_email?: string;
  service_coordinator_group?: string;
  assigned_group?: string;
  support_level?: string;
  watcher_group?: string;
  document_count?: string;
  comment_count?: string;
  customer_rating?: string;
  created_at?: string;
  updated_at?: string;
  latest_event_at?: string;
  created_by?: string;
  updated_by?: string;
  source?: string;
  pk?: string;
  sk?: string;
};

export type SupportTicketDetail = SupportTicketCompact & {
  agent?: string;
  tenant?: string;
  entity_type?: string;
  description?: string;
  documents?: SupportDocument[];
  timeline?: SupportTimelineEvent[];
  comments?: SupportComment[];
  resolution_summary?: string;
  customer_feedback?: string;
};

export type SupportTicketCreateInput = {
  ticket_type: SupportTicketType;
  priority: SupportTicketPriority;
  location: string;
  category: string;
  title: string;
  description: string;

  raised_on_behalf?: boolean;
  requester_name?: string;
  requester_email?: string;
};

export type SupportTicketUpdateInput = {
  ticket_ref: string;
  updates: {
    status?: SupportTicketStatus;
    priority?: SupportTicketPriority;
    location?: string;
    category?: string;
    title?: string;
    description?: string;

    support_level?: string;
    assigned_group?: string;
    service_coordinator_group?: string;
    watcher_group?: string;

    resolution_summary?: string;
    customer_rating?: string;
    customer_feedback?: string;

    comments?: SupportComment[];
    timeline?: SupportTimelineEvent[];
    documents?: SupportDocument[];

    document_count?: number;
    comment_count?: number;
    latest_event_at?: string;
  };
};