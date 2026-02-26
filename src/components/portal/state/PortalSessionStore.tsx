"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import type { AppKey } from "@/components/portal/apps";

/* =========================================================
   TYPES
   ========================================================= */

export type Mode = "operational" | "conversation";

export type SessionTaskKind = "quick_prompt" | "user_send";

export type SessionTask = {
  id: string;
  ts: number;

  appKey: AppKey;
  kind: SessionTaskKind;

  label?: string;
  prompt: string;

  status: "running" | "done" | "error";
  elapsedMs?: number;
};

export type SessionState = {
  mode: Mode;
  setMode: (m: Mode) => void;

  selectedAppKey: AppKey;
  setSelectedAppKey: (k: AppKey) => void;

  lastPrompt: string;
  lastAnswer: string;
  setLastExecution: (prompt: string, answer: string) => void;

  tasks: SessionTask[];
  addTask: (t: SessionTask) => void;
  updateTask: (id: string, patch: Partial<SessionTask>) => void;
  clearTasks: () => void;

  hydrateChatFromLastExecution: () => void;

  draft: string;
  setDraft: (v: string) => void;

  chat: unknown[];
  setChat: (v: unknown[]) => void;
};

const Ctx = createContext<SessionState | null>(null);

/* =========================================================
   STORAGE KEYS
   ========================================================= */

const STORAGE_MODE = "axtrace:mode";
const STORAGE_APP = "axtrace:selectedAppKey";
const STORAGE_LAST = "axtrace:lastExecution";
const STORAGE_TASKS = "axtrace:tasks";

/* =========================================================
   STORAGE HELPERS
   ========================================================= */

function safeRead(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeWrite(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {}
}

function parseMode(v: string | null): Mode | null {
  if (v === "operational") return "operational";
  if (v === "conversation" || v === "conversational") return "conversation";
  return null;
}

function defaultMode(): Mode {
  return "operational";
}

function defaultAppKey(): AppKey {
  return "tracey" as AppKey;
}

function readLast(): { prompt: string; answer: string } {
  const raw = safeRead(STORAGE_LAST);
  if (!raw) return { prompt: "", answer: "" };
  try {
    const j = JSON.parse(raw) as { prompt?: unknown; answer?: unknown };
    return {
      prompt: typeof j.prompt === "string" ? j.prompt : "",
      answer: typeof j.answer === "string" ? j.answer : "",
    };
  } catch {
    return { prompt: "", answer: "" };
  }
}

function readTasks(): SessionTask[] {
  const raw = safeRead(STORAGE_TASKS);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as SessionTask[]).filter(
      (t) =>
        t &&
        typeof t.id === "string" &&
        typeof t.ts === "number" &&
        typeof t.appKey === "string" &&
        typeof t.kind === "string" &&
        typeof t.prompt === "string" &&
        typeof t.status === "string"
    );
  } catch {
    return [];
  }
}

/* =========================================================
   EXTERNAL STORE (useSyncExternalStore)
   - No useEffect
   - ✅ Supports bootstrap to prevent hydration flip
   ========================================================= */

type Listener = () => void;

function createLocalStorageStore<T>(
  key: string,
  serverDefault: T,
  parse: (raw: string | null) => T,
  serialize: (v: T) => string,
  bootstrap?: T
) {
  const listeners = new Set<Listener>();
  let bootstrapped = false;

  const emit = () => {
    for (const l of listeners) l();
  };

  const subscribe = (listener: Listener) => {
    listeners.add(listener);

    const onStorage = (e: StorageEvent) => {
      if (e.storageArea !== window.localStorage) return;
      if (e.key !== key) return;
      emit();
    };

    window.addEventListener("storage", onStorage);

    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  };

  const getSnapshot = () => {
    // ✅ Bootstrap once on the client so URL/initialMode wins and we never flip
    if (!bootstrapped && bootstrap !== undefined) {
      bootstrapped = true;
      safeWrite(key, serialize(bootstrap));
      return bootstrap;
    }
    return parse(safeRead(key));
  };

  const getServerSnapshot = () => serverDefault;

  const set = (v: T) => {
    safeWrite(key, serialize(v));
    emit();
  };

  return { subscribe, getSnapshot, getServerSnapshot, set };
}

/* =========================================================
   PROVIDER
   ========================================================= */

export function PortalSessionProvider({
  children,
  initialMode,
  initialAppKey,
}: {
  children: React.ReactNode;
  initialMode?: Mode; // ✅ pass from server-derived initialVariant
  initialAppKey?: AppKey;
}) {
  const serverMode = initialMode ?? defaultMode();
  const serverApp = initialAppKey ?? defaultAppKey();

  // Create stores per-provider so bootstrap can differ per request
  const modeStore = useMemo(
    () =>
      createLocalStorageStore<Mode>(
        STORAGE_MODE,
        serverMode,
        (raw) => parseMode(raw) ?? serverMode,
        (v) => v,
        serverMode
      ),
    [serverMode]
  );

  const appStore = useMemo(
    () =>
      createLocalStorageStore<AppKey>(
        STORAGE_APP,
        serverApp,
        (raw) => ((raw as AppKey) || serverApp),
        (v) => String(v),
        serverApp
      ),
    [serverApp]
  );

  const mode = useSyncExternalStore(
    modeStore.subscribe,
    modeStore.getSnapshot,
    modeStore.getServerSnapshot
  );

  const selectedAppKey = useSyncExternalStore(
    appStore.subscribe,
    appStore.getSnapshot,
    appStore.getServerSnapshot
  );

  // Non-critical states can remain local
  const [draft, setDraft] = useState<string>("");
  const [chat, setChat] = useState<unknown[]>([]);

  const [lastPrompt, setLastPrompt] = useState<string>("");
  const [lastAnswer, setLastAnswer] = useState<string>("");
  const [tasks, setTasks] = useState<SessionTask[]>([]);

  const setMode = useCallback(
    (m: Mode) => {
      modeStore.set(m);
    },
    [modeStore]
  );

  const setSelectedAppKey = useCallback(
    (k: AppKey) => {
      appStore.set(k);
    },
    [appStore]
  );

  const setLastExecution = useCallback((prompt: string, answer: string) => {
    const p = String(prompt ?? "");
    const a = String(answer ?? "");
    setLastPrompt(p);
    setLastAnswer(a);
    safeWrite(STORAGE_LAST, JSON.stringify({ prompt: p, answer: a, ts: Date.now() }));
  }, []);

  const addTask = useCallback((t: SessionTask) => {
    setTasks((prev) => {
      const next = [t, ...prev].slice(0, 300);
      safeWrite(STORAGE_TASKS, JSON.stringify(next));
      return next;
    });
  }, []);

  const updateTask = useCallback((id: string, patch: Partial<SessionTask>) => {
    setTasks((prev) => {
      const next = prev.map((t) => (t.id === id ? { ...t, ...patch } : t));
      safeWrite(STORAGE_TASKS, JSON.stringify(next));
      return next;
    });
  }, []);

  const clearTasks = useCallback(() => {
    setTasks([]);
    safeWrite(STORAGE_TASKS, JSON.stringify([]));
  }, []);

  const hydrateChatFromLastExecution = useCallback(() => {
    // stable no-op
  }, []);

  const loadPersistedExtras = useCallback(() => {
    const last = readLast();
    const t = readTasks();
    setLastPrompt(last.prompt);
    setLastAnswer(last.answer);
    setTasks(t);
  }, []);

  const value = useMemo<SessionState>(
    () => ({
      mode,
      setMode,

      selectedAppKey,
      setSelectedAppKey,

      lastPrompt,
      lastAnswer,
      setLastExecution,

      tasks,
      addTask,
      updateTask,
      clearTasks,

      hydrateChatFromLastExecution,

      draft,
      setDraft,

      chat,
      setChat,
    }),
    [
      mode,
      setMode,
      selectedAppKey,
      setSelectedAppKey,
      lastPrompt,
      lastAnswer,
      setLastExecution,
      tasks,
      addTask,
      updateTask,
      clearTasks,
      hydrateChatFromLastExecution,
      draft,
      chat,
    ]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePortalSession() {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePortalSession must be used within PortalSessionProvider");
  return v;
}