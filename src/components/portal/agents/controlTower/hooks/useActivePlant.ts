"use client";

import { useCallback, useState } from "react";

export function useActivePlant() {
  const [activePlantName, setActivePlantName] = useState<string | null>(null);

  const activatePlant = useCallback((plantName: string | null) => {
    setActivePlantName(plantName);
  }, []);

  const clearActivePlant = useCallback(() => {
    setActivePlantName(null);
  }, []);

  return {
    activePlantName,
    activatePlant,
    clearActivePlant,
  };
}