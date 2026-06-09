"use client";

import {
  createContext,
  useContext,
  useReducer,
  ReactNode,
} from "react";

import type { AxQueueState } from "./types";

import {
  axQueueReducer,
  type AxQueueAction,
} from "./actions";

/* =========================
   CONTEXT TYPE
========================= */
type AxQueueContextType = {
  state: AxQueueState;
  dispatch: (action: AxQueueAction) => void;
};

/* =========================
   CONTEXT
========================= */
const AxQueueContext =
  createContext<AxQueueContextType | null>(null);

/* =========================
   INITIAL STATE
========================= */
const initialState: AxQueueState = {
  filters: [],
  selection: null,
  inbox: {
    items: [],
  },
};

/* =========================
   PROVIDER
========================= */
export function AxQueueProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [state, dispatch] = useReducer(
    axQueueReducer,
    initialState,
  );

  return (
    <AxQueueContext.Provider value={{ state, dispatch }}>
      {children}
    </AxQueueContext.Provider>
  );
}

/* =========================
   HOOK
========================= */
export function useAxQueue() {
  const context = useContext(AxQueueContext);

  if (!context) {
    throw new Error(
      "useAxQueue must be used within AxQueueProvider",
    );
  }

  return context;
}