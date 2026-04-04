"use client";

/* ======================================================================
   useLiveNumber.ts

   PURPOSE
   ----------------------------------------------------------------------
   - simulate live feed fluctuation
   - keeps UI stable (no jumpy layout)
   - configurable range + interval
   - no any
   ====================================================================== */

import { useEffect, useState } from "react";

type Options = {
  minDelta?: number;
  maxDelta?: number;
  intervalMs?: number;
  decimals?: number;
};

export function useLiveNumber(
  baseValue: number,
  options?: Options
): number {
  const {
    minDelta = -10,
    maxDelta = 10,
    intervalMs = 3000,
    decimals = 0,
  } = options || {};

  const [value, setValue] = useState<number>(baseValue);

  useEffect(() => {
    const interval = setInterval(() => {
      const delta =
        Math.random() * (maxDelta - minDelta) + minDelta;

      const next = baseValue + delta;

      const rounded =
        decimals > 0
          ? parseFloat(next.toFixed(decimals))
          : Math.round(next);

      setValue(rounded);
    }, intervalMs);

    return () => clearInterval(interval);
  }, [baseValue, minDelta, maxDelta, intervalMs, decimals]);

  return value;
}