"use client";

import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { MetricProvenance } from "@/types/model";
import { cn } from "@/lib/utils";

/** Gray em-dash for null / missing data (never rendered as 0). */
export function NullDash({ className }: { className?: string }) {
  return (
    <span
      className={cn("text-muted-foreground/60", className)}
      aria-label="No public data"
    >
      —
    </span>
  );
}

/** Small "Estimated" badge for values flagged as unverified, with tooltip. */
export function EstimatedBadge({ className }: { className?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className={className}>
          <Badge variant="estimated" className="cursor-help px-1.5 py-0 text-[10px]">
            Estimated
          </Badge>
        </span>
      </TooltipTrigger>
      <TooltipContent>
        Estimated value — not yet verified against its source.
      </TooltipContent>
    </Tooltip>
  );
}

/** A metric value with optional Estimated badge; null renders a gray dash. */
export function MetricValue({
  value,
  placeholder,
  className,
  badge = true,
}: {
  value: ReactNode | null;
  placeholder?: boolean;
  className?: string;
  badge?: boolean;
}) {
  if (value == null || value === "—") return <NullDash className={className} />;
  return (
    <span className={cn("inline-flex items-center gap-1.5 tabular-nums", className)}>
      {value}
      {placeholder && badge && <EstimatedBadge />}
    </span>
  );
}

/** Source, retrieved date and placeholder status for a metric. */
export function SourceInfo({
  provenance,
  fallbackSources,
}: {
  provenance: MetricProvenance;
  fallbackSources?: string[];
}) {
  return (
    <div className="space-y-1 text-xs text-muted-foreground">
      {provenance.placeholder && (
        <p className="font-medium text-amber-600 dark:text-amber-400">
          Estimated value — not yet verified against its source.
        </p>
      )}
      <p>
        Source:{" "}
        {provenance.source_url ? (
          <a
            href={provenance.source_url}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-2 hover:text-foreground"
          >
            {provenance.source_url}
          </a>
        ) : fallbackSources && fallbackSources.length > 0 ? (
          <span>
            not yet verified — expected from{" "}
            {fallbackSources.map((s, i) => (
              <span key={s}>
                {i > 0 && ", "}
                <a
                  href={s}
                  target="_blank"
                  rel="noreferrer"
                  className="underline underline-offset-2 hover:text-foreground"
                >
                  {new URL(s).hostname}
                </a>
              </span>
            ))}
          </span>
        ) : (
          <NullDash />
        )}
      </p>
      <p>Retrieved: {provenance.retrieved ?? <NullDash />}</p>
    </div>
  );
}
