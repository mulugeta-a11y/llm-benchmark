"use client";

import { motion } from "framer-motion";
import { taskProfiles } from "@/lib/data";
import { useTaskProfile } from "@/hooks/use-task-profile";
import { cn } from "@/lib/utils";
import type { TaskProfileId } from "@/types/model";

const SHORT_LABELS: Record<TaskProfileId, string> = {
  light: "Light Agent",
  standard: "Standard Agent",
  long: "Long Horizon Agent",
};

/**
 * Global task-profile selector. Switching profiles instantly recomputes
 * Cost per Successful Task everywhere in the app.
 */
export function ProfileSelector({ className }: { className?: string }) {
  const { profileId, setProfileId } = useTaskProfile();

  return (
    <div
      role="radiogroup"
      aria-label="Task profile"
      className={cn(
        "inline-flex rounded-lg border bg-muted/50 p-1",
        className
      )}
    >
      {taskProfiles.map((p) => {
        const active = p.id === profileId;
        return (
          <button
            key={p.id}
            role="radio"
            aria-checked={active}
            onClick={() => setProfileId(p.id)}
            title={`${p.label} · ${p.in_tok.toLocaleString()} in / ${p.out_tok.toLocaleString()} out tokens`}
            className={cn(
              "relative rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              active
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {active && (
              <motion.span
                layoutId="profile-pill"
                className="absolute inset-0 rounded-md bg-background shadow-sm ring-1 ring-border"
                transition={{ type: "spring", stiffness: 400, damping: 32 }}
              />
            )}
            <span className="relative z-10">{SHORT_LABELS[p.id]}</span>
          </button>
        );
      })}
    </div>
  );
}
