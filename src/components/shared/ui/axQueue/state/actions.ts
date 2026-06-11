import type { AxQueueState, AxQueueInboxItem } from "./types";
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
      type: "TOGGLE_FILTER_VALUE";
      key: string;
      value: string;
    }
  | {
      type: "CLEAR_FILTERS";
    }
  | {
      type: "SET_COLLAPSED_FILTER_GROUPS";
      keys: string[];
    }
  | {
      type: "TOGGLE_FILTER_GROUP";
      key: string;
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
          ...state.filters.filter((filter) => filter.key !== action.key),
          {
            key: action.key,
            values: [action.value],
          },
        ],
      };
    }

    case "TOGGLE_FILTER_VALUE": {
      const currentFilter = state.filters.find(
        (filter) => filter.key === action.key,
      );

      const currentValues = currentFilter?.values ?? [];

      const nextValues = currentValues.includes(action.value)
        ? currentValues.filter((value) => value !== action.value)
        : [...currentValues, action.value];

      return {
        ...state,
        filters: nextValues.length
          ? [
              ...state.filters.filter((filter) => filter.key !== action.key),
              {
                key: action.key,
                values: nextValues,
              },
            ]
          : state.filters.filter((filter) => filter.key !== action.key),
      };
    }

    case "CLEAR_FILTERS": {
      return {
        ...state,
        filters: [],
      };
    }

    case "SET_COLLAPSED_FILTER_GROUPS": {
      return {
        ...state,
        collapsedFilterGroupKeys: action.keys,
      };
    }

    case "TOGGLE_FILTER_GROUP": {
      const isCollapsed = state.collapsedFilterGroupKeys.includes(action.key);

      return {
        ...state,
        collapsedFilterGroupKeys: isCollapsed
          ? state.collapsedFilterGroupKeys.filter((key) => key !== action.key)
          : [...state.collapsedFilterGroupKeys, action.key],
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
