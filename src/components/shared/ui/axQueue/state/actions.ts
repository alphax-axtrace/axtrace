import type {
  AxQueueState,
  AxQueueFilterState,
  AxQueueInboxItem,
} from "./types";
import { normalizeInboxItems } from "./normalizeInboxItems";
/* =========================
   ACTION TYPES
========================= */
export type AxQueueAction =
  | {
      type: "SET_FILTER";
      key: string;
      value: string;
    }
  | {
      type: "CLEAR_FILTERS";
    }
  | {
      type: "SELECT_STAT";
      statKey: string;
    }
  | {
      type: "SELECT_ITEM";
      itemId: string;
    }
  | {
      type: "SET_INBOX_ITEMS";
      items: AxQueueInboxItem[];
    }
  | {
      type: "APPROVE_ITEM";
      itemId: string;
    }
  | {
      type: "REJECT_ITEM";
      itemId: string;
    }
  | {
      type: "ESCALATE_ITEM";
      itemId: string;
    }
  | {
      type: "RESOLVE_ITEM";
      itemId: string;
    };

/* =========================
   REDUCER
========================= */
export function axQueueReducer(
  state: AxQueueState,
  action: AxQueueAction,
): AxQueueState {
  switch (action.type) {
    /* =========================
       FILTERS
    ========================= */

    case "SET_FILTER": {
      return {
        ...state,
        filters: [
          ...state.filters.filter((f) => f.key !== action.key),
          {
            key: action.key,
            value: action.value,
          },
        ],
      };
    }

    case "CLEAR_FILTERS": {
      return {
        ...state,
        filters: [],
      };
    }

    /* =========================
       SELECTION
    ========================= */

    case "SELECT_STAT": {
      return {
        ...state,
        selection: {
          ...state.selection,
          statKey: action.statKey,
          itemId: undefined,
        },
      };
    }

    case "SELECT_ITEM": {
      return {
        ...state,
        selection: {
          ...state.selection,
          itemId: action.itemId,
        },
      };
    }

    /* =========================
       INBOX
    ========================= */

    case "SET_INBOX_ITEMS": {
      return {
        ...state,
        inbox: {
          items: action.items,
        },
      };
    }

    /* =========================
       WORKFLOW ACTIONS
    ========================= */

    case "APPROVE_ITEM": {
      const updatedItems = state.inbox.items.map((item) => {
        if (item.id !== action.itemId) return item;

        return {
          ...item,
          status: "resolved",
        };
      });

      return {
        ...state,
        inbox: {
          items: normalizeInboxItems(updatedItems),
        },
      };
    }

    case "RESOLVE_ITEM": {
      const updatedItems = state.inbox.items.map((item) => {
        if (item.id !== action.itemId) return item;

        return {
          ...item,
          status: "resolved",
        };
      });

      return {
        ...state,
        inbox: {
          items: normalizeInboxItems(updatedItems),
        },
      };
    }

    case "REJECT_ITEM": {
      const updatedItems = state.inbox.items.map((item) => {
        if (item.id !== action.itemId) return item;

        return {
          ...item,
          status: "open",
        };
      });

      return {
        ...state,
        inbox: {
          items: normalizeInboxItems(updatedItems),
        },
      };
    }

    case "ESCALATE_ITEM": {
      const updatedItems = state.inbox.items.map((item) => {
        if (item.id !== action.itemId) return item;

        return {
          ...item,
          status: "pending",
        };
      });

      return {
        ...state,
        inbox: {
          items: normalizeInboxItems(updatedItems),
        },
      };
    }

    default:
      return state;
  }
}
