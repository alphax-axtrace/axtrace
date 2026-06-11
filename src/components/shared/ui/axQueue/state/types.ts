export type AxQueueFilterState = {
  key: string;
  values: string[];
};

export type AxQueueSelectionState = {
  statKey?: string;
  itemId?: string;
};

export type AxQueueInboxItem = {
  id: string;
  title: string;
  subtitle?: string;
  meta?: string;
  metaLines?: string[];
  type: "finance" | "ops" | "control" | "system";
  status: "open" | "pending" | "resolved";
};

export type AxQueueInboxState = {
  items: AxQueueInboxItem[];
};

export type AxQueueState = {
  filters: AxQueueFilterState[];

  collapsedFilterGroupKeys: string[];

  selection: AxQueueSelectionState | null;

  inbox: AxQueueInboxState;
};
