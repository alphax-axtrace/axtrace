"use client";

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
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
   STORAGE HELPERS (NO EFFECT HYDRATION)
   ========================================================= */

function hasWindow(): boolean {
  return typeof window !== "undefined";
}

function safeRead(key: string): string | null {
  if (!hasWindow()) return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeWrite(key: string, value: string) {
  if (!hasWindow()) return;
  try {
    window.localStorage.setItem(key, value);
  } catch {}
}

function parseMode(v: string | null): Mode | null {
  if (v === "operational") return "operational";
  if (v === "conversation" || v === "conversational") return "conversation";
  return null;
}

function defaultAppKey(): AppKey {
  return "tracey" as AppKey;
}

function readInitialMode(): Mode {
  const saved = parseMode(safeRead(STORAGE_MODE));
  return saved ?? "operational";
}

function readInitialAppKey(): AppKey {
  const saved = safeRead(STORAGE_APP);
  return (saved as AppKey) || defaultAppKey();
}

function readInitialLast(): { prompt: string; answer: string } {
  const raw = safeRead(STORAGE_LAST);
  if (!raw) return { prompt: "", answer: "" };
  try {
    const j = JSON.parse(raw) as { prompt?: string; answer?: string };
    return {
      prompt: typeof j.prompt === "string" ? j.prompt : "",
      answer: typeof j.answer === "string" ? j.answer : "",
    };
  } catch {
    return { prompt: "", answer: "" };
  }
}

function readInitialTasks(): SessionTask[] {
  const raw = safeRead(STORAGE_TASKS);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // minimal validation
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
   PROVIDER
   ========================================================= */

export function PortalSessionProvider({ children }: { children: React.ReactNode }) {
  // ✅ Initialize from storage without any effect (avoids lint warning)
  const [mode, setModeState] = useState<Mode>(() => readInitialMode());
  const [selectedAppKey, setSelectedAppKeyState] = useState<AppKey>(() => readInitialAppKey());

  const [draft, setDraft] = useState("");
  const [chat, setChat] = useState<unknown[]>([]);
  const [tasks, setTasks] = useState<SessionTask[]>(() => readInitialTasks());

  const initialLast = useMemo(() => readInitialLast(), []);
  const [lastPrompt, setLastPrompt] = useState<string>(initialLast.prompt);
  const [lastAnswer, setLastAnswer] = useState<string>(initialLast.answer);

  const setMode = useCallback((m: Mode) => {
    setModeState(m);
    safeWrite(STORAGE_MODE, m);
  }, []);

  const setSelectedAppKey = useCallback((k: AppKey) => {
    setSelectedAppKeyState(k);
    safeWrite(STORAGE_APP, String(k));
  }, []);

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