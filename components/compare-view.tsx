"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Check,
  ClipboardCopy,
  FileDown,
  Link2,
  Plus,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EstimatedBadge, NullDash } from "@/components/metric";
import { ProfileSelector } from "@/components/profile-selector";
import { useTaskProfile } from "@/hooks/use-task-profile";
import { models } from "@/lib/data";
import {
  ARCHITECTURE_LABELS,
  HARDWARE_LABELS,
  TIER_LABELS,
  bestWorst,
  costPerSuccessfulTask,
  type Direction,
} from "@/lib/metrics";
import { buildCompareUrl, copyToClipboard, printAsPdf } from "@/utils/export";
import { cn } from "@/lib/utils";
import type { Model, TaskProfile } from "@/types/model";

/* ------------------------------------------------------------------ */
/* Row definitions                                                     */
/* ------------------------------------------------------------------ */

interface CompareRow {
  label: string;
  direction?: Direction;
  value: (m: Model, p: TaskProfile) => number | null;
  render: (m: Model, p: TaskProfile) => React.ReactNode;
}

const ROWS: CompareRow[] = [
  {
    label: "Tool calling accuracy",
    direction: "higher",
    value: (m) => m.tool_calling_accuracy?.value ?? null,
    render: (m) =>
      m.tool_calling_accuracy?.value == null ? (
        <NullDash />
      ) : (
        <>
          {m.tool_calling_accuracy.value.toFixed(1)}%
          {m.tool_calling_accuracy.placeholder && <EstimatedBadge className="ml-1.5" />}
        </>
      ),
  },
  {
    label: "Reliability",
    direction: "higher",
    value: (m) => m.reliability?.value ?? null,
    render: (m) =>
      m.reliability?.value == null ? (
        <NullDash />
      ) : (
        <>
          {m.reliability.value.toFixed(1)}%
          {m.reliability.placeholder && <EstimatedBadge className="ml-1.5" />}
        </>
      ),
  },
  {
    label: "Speed",
    direction: "higher",
    value: (m) => m.speed?.value ?? null,
    render: (m) =>
      m.speed?.value == null ? (
        <NullDash />
      ) : (
        <>
          {Math.round(m.speed.value)} tok/s
          {m.speed.placeholder && <EstimatedBadge className="ml-1.5" />}
        </>
      ),
  },
  {
    label: "Cost / successful task",
    direction: "lower",
    value: (m, p) => costPerSuccessfulTask(m, p),
    render: (m, p) => {
      const c = costPerSuccessfulTask(m, p);
      return c == null ? (
        <NullDash />
      ) : (
        <>
          ${c.toFixed(3)}
          {(m.pricing.placeholder || m.reliability.placeholder) && (
            <EstimatedBadge className="ml-1.5" />
          )}
        </>
      );
    },
  },
  {
    label: "Input price / Mtok",
    direction: "lower",
    value: (m) => m.pricing?.price_input_mtok ?? null,
    render: (m) =>
      m.pricing?.price_input_mtok == null ? (
        <NullDash />
      ) : (
        <>
          ${m.pricing.price_input_mtok.toFixed(2)}
          {m.pricing.placeholder && <EstimatedBadge className="ml-1.5" />}
        </>
      ),
  },
  {
    label: "Output price / Mtok",
    direction: "lower",
    value: (m) => m.pricing?.price_output_mtok ?? null,
    render: (m) =>
      m.pricing?.price_output_mtok == null ? (
        <NullDash />
      ) : (
        <>
          ${m.pricing.price_output_mtok.toFixed(2)}
          {m.pricing.placeholder && <EstimatedBadge className="ml-1.5" />}
        </>
      ),
  },
  {
    label: "Total parameters",
    value: (m) => m.deployment_footprint.params_total_b,
    render: (m) =>
      m.deployment_footprint.params_total_b == null ? (
        <NullDash />
      ) : (
        `${m.deployment_footprint.params_total_b}B`
      ),
  },
  {
    label: "Active parameters",
    value: (m) => m.deployment_footprint.params_active_b,
    render: (m) =>
      m.deployment_footprint.params_active_b == null ? (
        <NullDash />
      ) : (
        `${m.deployment_footprint.params_active_b}B`
      ),
  },
  {
    label: "Architecture",
    value: () => null,
    render: (m) => ARCHITECTURE_LABELS[m.deployment_footprint.architecture],
  },
  {
    label: "Tier",
    value: () => null,
    render: (m) => TIER_LABELS[m.deployment_footprint.tier],
  },
  {
    label: "Min hardware",
    value: () => null,
    render: (m) => HARDWARE_LABELS[m.deployment_footprint.min_hardware],
  },
  {
    label: "License",
    value: () => null,
    render: (m) => m.deployment_footprint.license,
  },
  {
    label: "Open weights",
    value: () => null,
    render: (m) => (m.deployment_footprint.open_weights ? "Yes" : "No"),
  },
  {
    label: "Commercial use",
    value: () => null,
    render: (m) =>
      m.deployment_footprint.commercial_use == null ? (
        <NullDash />
      ) : m.deployment_footprint.commercial_use ? (
        "Yes"
      ) : (
        "No"
      ),
  },
];

/** Mini bar to visualize relative differences within a row. */
function DiffBar({
  value,
  min,
  max,
  direction,
  highlight,
}: {
  value: number | null;
  min: number;
  max: number;
  direction: Direction;
  highlight: "best" | "worst" | null;
}) {
  if (value == null || max === min) return null;
  const frac = (value - min) / (max - min);
  const goodness = direction === "higher" ? frac : 1 - frac;
  return (
    <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-muted">
      <motion.div
        className={cn(
          "h-full rounded-full",
          highlight === "best"
            ? "bg-emerald-500"
            : highlight === "worst"
              ? "bg-red-500"
              : "bg-primary/50"
        )}
        initial={{ width: 0 }}
        animate={{ width: `${Math.max(4, goodness * 100)}%` }}
        transition={{ duration: 0.4, ease: "easeOut" }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Main view                                                           */
/* ------------------------------------------------------------------ */

export function CompareView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { profile } = useTaskProfile();
  const [copied, setCopied] = useState<"url" | "text" | null>(null);

  const ids = useMemo(() => {
    const param = searchParams.get("models");
    const parsed = (param ? param.split(",") : [])
      .map((s) => s.trim())
      .filter((id) => models.some((m) => m.id === id));
    return Array.from(new Set(parsed)).slice(0, 5);
  }, [searchParams]);

  const selected = useMemo(
    () => ids.map((id) => models.find((m) => m.id === id)!),
    [ids]
  );

  const setIds = useCallback(
    (next: string[]) => {
      router.replace(
        next.length ? `/compare?models=${next.join(",")}` : "/compare",
        { scroll: false }
      );
    },
    [router]
  );

  const available = models.filter((m) => !ids.includes(m.id));

  const highlights = useMemo(() => {
    return ROWS.map((row) => {
      if (!row.direction) return { best: [], worst: [] };
      return bestWorst(
        selected.map((m) => row.value(m, profile)),
        row.direction
      );
    });
  }, [selected, profile]);

  const rowExtents = useMemo(
    () =>
      ROWS.map((row) => {
        const vals = selected
          .map((m) => row.value(m, profile))
          .filter((v): v is number => v != null);
        return vals.length
          ? { min: Math.min(...vals), max: Math.max(...vals) }
          : null;
      }),
    [selected, profile]
  );

  const shareUrl = useCallback(async () => {
    if (await copyToClipboard(buildCompareUrl(ids))) {
      setCopied("url");
      setTimeout(() => setCopied(null), 2000);
    }
  }, [ids]);

  const copyText = useCallback(async () => {
    const lines: string[] = [
      `Model comparison (${profile.label})`,
      "",
      ["Metric", ...selected.map((m) => m.name)].join(" | "),
    ];
    for (const row of ROWS) {
      const cells = selected.map((m) => {
        const v = row.value(m, profile);
        if (row.label === "Cost / successful task" && v != null)
          return `$${v.toFixed(3)}`;
        if (v != null) return String(v);
        // Fall back to plain-text render for categorical rows.
        const r = row.render(m, profile);
        return typeof r === "string" ? r : "—";
      });
      lines.push([row.label, ...cells].join(" | "));
    }
    if (await copyToClipboard(lines.join("\n"))) {
      setCopied("text");
      setTimeout(() => setCopied(null), 2000);
    }
  }, [selected, profile]);

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="no-print flex flex-wrap items-center gap-2">
        {selected.map((m) => (
          <Badge key={m.id} variant="secondary" className="gap-1 py-1 text-sm">
            {m.name}
            <button
              aria-label={`Remove ${m.name}`}
              onClick={() => setIds(ids.filter((i) => i !== m.id))}
              className="ml-1 rounded-full hover:text-destructive"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </Badge>
        ))}
        {ids.length < 5 && (
          <Select
            value=""
            onValueChange={(v) => setIds([...ids, v])}
          >
            <SelectTrigger className="h-8 w-[190px]" aria-label="Add model to comparison">
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <Plus className="h-3.5 w-3.5" />
                <SelectValue placeholder="Add model" />
              </span>
            </SelectTrigger>
            <SelectContent>
              {available.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <ProfileSelector />
        </div>
      </div>

      {selected.length < 2 ? (
        <div className="rounded-lg border border-dashed p-12 text-center text-muted-foreground">
          <p className="font-medium text-foreground">Select 2–5 models to compare</p>
          <p className="mt-1 text-sm">
            Use “Add model” above, or select models from the{" "}
            <Link href="/" className="underline underline-offset-2">
              dashboard table
            </Link>
            .
          </p>
        </div>
      ) : (
        <>
          <div className="no-print flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="gap-1.5" onClick={shareUrl}>
              {copied === "url" ? (
                <Check className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <Link2 className="h-3.5 w-3.5" />
              )}
              {copied === "url" ? "Link copied" : "Share URL"}
            </Button>
            <Button variant="outline" size="sm" className="gap-1.5" onClick={copyText}>
              {copied === "text" ? (
                <Check className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <ClipboardCopy className="h-3.5 w-3.5" />
              )}
              {copied === "text" ? "Copied" : "Copy comparison"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={printAsPdf}
            >
              <FileDown className="h-3.5 w-3.5" />
              Download PDF
            </Button>
          </div>

          {/* Comparison grid */}
          <div className="print-area overflow-x-auto rounded-lg border">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b bg-muted/40">
                  <th className="w-48 px-4 py-3 text-left font-medium text-muted-foreground">
                    Metric
                  </th>
                  {selected.map((m) => (
                    <th key={m.id} className="px-4 py-3 text-left">
                      <Link
                        href={`/models/${m.id}`}
                        className="font-semibold hover:underline"
                      >
                        {m.name}
                      </Link>
                      <div className="text-xs font-normal text-muted-foreground">
                        {m.developer}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ROWS.map((row, ri) => {
                  const extent = rowExtents[ri];
                  return (
                    <tr key={row.label} className="border-b last:border-0">
                      <td className="px-4 py-3 font-medium text-muted-foreground">
                        {row.label}
                      </td>
                      {selected.map((m, ci) => {
                        const isBest = highlights[ri].best.includes(ci);
                        const isWorst = highlights[ri].worst.includes(ci);
                        return (
                          <td
                            key={m.id}
                            className={cn(
                              "px-4 py-3 tabular-nums transition-colors",
                              isBest &&
                                "bg-emerald-50 font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
                              isWorst &&
                                "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400"
                            )}
                          >
                            {row.render(m, profile)}
                            {row.direction && extent && (
                              <DiffBar
                                value={row.value(m, profile)}
                                min={extent.min}
                                max={extent.max}
                                direction={row.direction}
                                highlight={isBest ? "best" : isWorst ? "worst" : null}
                              />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground">
            <span className="mr-3 inline-flex items-center gap-1">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" /> best in row
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-2 w-2 rounded-full bg-red-500" /> worst in row
            </span>
            <span className="ml-3">Costs use the selected task profile.</span>
          </p>
        </>
      )}
    </div>
  );
}
