import type { ReactNode } from "react";

export type MdmRecordStatus = "ACTIVE" | "INACTIVE";

export type MdmListItem = {
  id: string;
  title: string;
  subtitle?: string;
  address?: string;
  operating?: string;
  requirement?: string[];   // 🚀 force correct model
  meta?: string;
  status?: MdmRecordStatus | string;
};

export type MdmEntityTableLabels = {
  primary: string;
  address: string;
  operating: string;
  requirement: string;
  status: string;
  actions: string;
};

/* ✅ STRICT + SAFE (NO any, NO undefined leak) */
export type MdmColumnConfig<T> = {
  key: string;
  label: string;
  width?: string;
  align?: "left" | "center" | "right";
  sortable?: boolean;

  // ✅ allow safe rendering for array fields
  render: (item: T) => string | string[];

  getSortValue?: (item: T) => string;
};

export type MdmEntityConfig<T> = {
  title: string;
  recordsLoadedLabel: (count: number) => string;
  createButtonLabel: string;
  searchPlaceholder: string;
  tableLabels: MdmEntityTableLabels;

  columns?: MdmColumnConfig<T>[];

  fetchItems: () => Promise<T[]>;
  saveItem: (item: T) => Promise<void>;

  toggleItemStatus?: (
    item: T,
    nextStatus: MdmRecordStatus
  ) => Promise<void>;

  getItemId: (item: T) => string;
  getSearchText: (item: T) => string;
  toListItem: (item: T) => MdmListItem;

  renderModal: (props: {
    open: boolean;
    mode: "create" | "edit";
    item: T | null;
    onClose: () => void;
    onSave: (item: T) => void | Promise<void>;
  }) => ReactNode;
};