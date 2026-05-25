"use client";

/* ======================================================================
   useWeeklyBoardDnD.ts
   PURPOSE: Centralized drag & drop logic

   CHANGE LOG
   2026-05-25
    - CHANGE: remove explicit `any` usage in useWeeklyBoardDnD.ts
    - CHANGE: introduce `DragEventLike` type for safe event structure handling
    - CHANGE: replace `any` state with `unknown` for active drag item
    - KEEP: existing drag lifecycle behavior (start, over, end) unchanged
    - RESULT: type-safe DnD hook without affecting drag-and-drop functionality
   ====================================================================== */

import { useState } from "react";

type DragEventLike = {
  active?: unknown;
  over?: {
    id?: string | number | null;
  } | null;
};

export default function useWeeklyBoardDnD() {
  const [active, setActive] = useState<unknown>(null);
  const [over, setOver] = useState<string | null>(null);

  function onDragStart(event: DragEventLike) {
    setActive(event.active ?? null);
  }

  function onDragOver(event: DragEventLike) {
    const overId = event.over?.id;
    setOver(typeof overId === "string" ? overId : null);
  }

  function onDragEnd() {
    setActive(null);
    setOver(null);
  }

  return {
    active,
    over,
    onDragStart,
    onDragOver,
    onDragEnd,
  };
}