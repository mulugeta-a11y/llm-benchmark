"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { getProfile } from "@/lib/metrics";
import type { TaskProfile, TaskProfileId } from "@/types/model";

interface TaskProfileContextValue {
  profileId: TaskProfileId;
  profile: TaskProfile;
  setProfileId: (id: TaskProfileId) => void;
}

const TaskProfileContext = createContext<TaskProfileContextValue | null>(null);

export function TaskProfileProvider({ children }: { children: ReactNode }) {
  const [profileId, setStored] = useLocalStorage<TaskProfileId>(
    "ame:task-profile",
    "standard"
  );

  const setProfileId = useCallback(
    (id: TaskProfileId) => setStored(id),
    [setStored]
  );

  const value = useMemo(
    () => ({ profileId, profile: getProfile(profileId), setProfileId }),
    [profileId, setProfileId]
  );

  return (
    <TaskProfileContext.Provider value={value}>
      {children}
    </TaskProfileContext.Provider>
  );
}

export function useTaskProfile(): TaskProfileContextValue {
  const ctx = useContext(TaskProfileContext);
  if (!ctx)
    throw new Error("useTaskProfile must be used within TaskProfileProvider");
  return ctx;
}
