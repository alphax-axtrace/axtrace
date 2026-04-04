"use client";

import { useEffect, useState } from "react";

export function useControlTowerClock(refreshMs = 3000): string {
  const [time, setTime] = useState<string>("");

  useEffect(() => {
    const update = () =>
      setTime(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );

    update();
    const interval = window.setInterval(update, refreshMs);
    return () => window.clearInterval(interval);
  }, [refreshMs]);

  return time;
}