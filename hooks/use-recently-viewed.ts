"use client";

import { useCallback, useEffect } from "react";
import { useLocalStorage } from "@/hooks/use-local-storage";

const MAX_RECENT = 6;

export function useRecentlyViewed() {
  const [recent, setRecent, hydrated] = useLocalStorage<string[]>(
    "ame:recently-viewed",
    []
  );

  const record = useCallback(
    (id: string) =>
      setRecent((prev) => [id, ...prev.filter((r) => r !== id)].slice(0, MAX_RECENT)),
    [setRecent]
  );

  return { recent, record, hydrated };
}

/** Records a model view on mount (for use in model detail pages). */
export function useRecordView(id: string) {
  const { record } = useRecentlyViewed();
  useEffect(() => {
    record(id);
  }, [id, record]);
}
