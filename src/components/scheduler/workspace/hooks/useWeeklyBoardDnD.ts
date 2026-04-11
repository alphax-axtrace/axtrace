"use client";

/* ======================================================================
   useWeeklyBoardDnD.ts
   PURPOSE: Centralized drag & drop logic
   ====================================================================== */

import { useState } from "react";

export default function useWeeklyBoardDnD() {
  const [active, setActive] = useState<any>(null);
  const [over, setOver] = useState<string | null>(null);

  function onDragStart(event: any) {
    setActive(event.active);
  }

  function onDragOver(event: any) {
    setOver(event.over?.id ?? null);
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