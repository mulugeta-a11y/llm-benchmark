"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Medal, Trophy } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { EstimatedBadge } from "@/components/metric";
import { ProfileSelector } from "@/components/profile-selector";
import { useTaskProfile } from "@/hooks/use-task-profile";
import {
  HARDWARE_LABELS,
  costPerSuccessfulTask,
  scoreModels,
} from "@/lib/metrics";
import type { PriorityWeights } from "@/types/model";

const PRIORITIES: Array<{
  key: keyof PriorityWeights;
  label: string;
  hint: string;
}> = [
  { key: "cost", label: "Lowest cost", hint: "Cheapest successful task" },
  { key: "reliability", label: "Highest reliability", hint: "Fewest failed runs" },
  { key: "speed", label: "Fastest", hint: "Output throughput" },
  { key: "toolCalling", label: "Best tool calling", hint: "BFCL accuracy" },
  {
    key: "footprint",
    label: "Smallest deployment footprint",
    hint: "Runs on modest hardware",
  },
];

const DEFAULT_WEIGHTS: PriorityWeights = {
  cost: 30,
  reliability: 30,
  speed: 15,
  toolCalling: 15,
  footprint: 10,
};

const PRESETS: Array<{ label: string; weights: PriorityWeights }> = [
  { label: "Balanced", weights: DEFAULT_WEIGHTS },
  {
    label: "Budget agent",
    weights: { cost: 55, reliability: 20, speed: 10, toolCalling: 10, footprint: 5 },
  },
  {
    label: "Mission-critical",
    weights: { cost: 10, reliability: 45, speed: 10, toolCalling: 30, footprint: 5 },
  },
  {
    label: "Self-hosted",
    weights: { cost: 15, reliability: 20, speed: 15, toolCalling: 15, footprint: 35 },
  },
];

/** Adjust one weight and proportionally rescale the rest to keep total = 100. */
function rebalance(
  weights: PriorityWeights,
  key: keyof PriorityWeights,
  next: number
): PriorityWeights {
  const clamped = Math.max(0, Math.min(100, next));
  const othersTotal = 100 - weights[key];
  const nextOthersTotal = 100 - clamped;
  const result = { ...weights, [key]: clamped };
  const otherKeys = PRIORITIES.map((p) => p.key).filter((k) => k !== key);
  if (othersTotal <= 0) {
    // All weight was on `key`; distribute the remainder evenly.
    for (const k of otherKeys) result[k] = nextOthersTotal / otherKeys.length;
  } else {
    for (const k of otherKeys) {
      result[k] = (weights[k] / othersTotal) * nextOthersTotal;
    }
  }
  return result;
}

export function DecisionAssistant() {
  const { profile } = useTaskProfile();
  const [weights, setWeights] = useState<PriorityWeights>(DEFAULT_WEIGHTS);

  const ranked = useMemo(() => scoreModels(weights, profile), [weights, profile]);
  const winner = ranked[0];
  const runnerUp = ranked[1];

  const explanation = useMemo(() => {
    if (!winner) return [];
    const m = winner.model;
    const reasons: string[] = [];
    const entries = PRIORITIES.map((p) => ({
      ...p,
      weight: weights[p.key],
      sub: winner.subscores[p.key],
    }))
      .filter((e) => e.weight > 1 && e.sub != null)
      .sort((a, b) => b.weight * (b.sub ?? 0) - a.weight * (a.sub ?? 0));

    for (const e of entries.slice(0, 3)) {
      const pct = Math.round((e.sub ?? 0) * 100);
      switch (e.key) {
        case "cost": {
          const c = costPerSuccessfulTask(m, profile);
          reasons.push(
            `Cost: ${c != null ? `$${c.toFixed(3)}` : "n/a"} per successful ${profile.id} task — better than ${pct}% of the field, and you weighted cost at ${Math.round(e.weight)}%.`
          );
          break;
        }
        case "reliability":
          if (m.reliability.value != null)
            reasons.push(
              `Reliability: ${m.reliability.value.toFixed(1)}% across multi-turn benchmarks (top ${100 - pct <= 0 ? 1 : 100 - pct}% of range), weighted ${Math.round(e.weight)}%.`
            );
          break;
        case "speed":
          if (m.speed.value != null)
            reasons.push(
              `Speed: ${Math.round(m.speed.value)} tok/s median throughput, weighted ${Math.round(e.weight)}%.`
            );
          break;
        case "toolCalling":
          if (m.tool_calling_accuracy.value != null)
            reasons.push(
              `Tool calling: ${m.tool_calling_accuracy.value.toFixed(1)}% BFCL accuracy, weighted ${Math.round(e.weight)}%.`
            );
          break;
        case "footprint":
          reasons.push(
            `Footprint: runs on ${HARDWARE_LABELS[m.deployment_footprint.min_hardware].toLowerCase()}, weighted ${Math.round(e.weight)}%.`
          );
          break;
      }
    }
    return reasons;
  }, [winner, weights, profile]);

  const anyPlaceholder =
    winner &&
    (winner.model.reliability.placeholder ||
      winner.model.pricing.placeholder ||
      winner.model.speed.placeholder ||
      winner.model.tool_calling_accuracy.placeholder);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      {/* Sliders */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Your priorities</CardTitle>
          <CardDescription>
            Weights always total 100% — moving one slider rebalances the others.
          </CardDescription>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {PRESETS.map((p) => (
              <Button
                key={p.label}
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                onClick={() => setWeights(p.weights)}
              >
                {p.label}
              </Button>
            ))}
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          {PRIORITIES.map((p) => (
            <div key={p.key}>
              <div className="mb-1.5 flex items-baseline justify-between">
                <div>
                  <span className="text-sm font-medium">{p.label}</span>
                  <span className="ml-2 hidden text-xs text-muted-foreground sm:inline">
                    {p.hint}
                  </span>
                </div>
                <span className="text-sm font-semibold tabular-nums">
                  {Math.round(weights[p.key])}%
                </span>
              </div>
              <Slider
                value={[weights[p.key]]}
                min={0}
                max={100}
                step={1}
                aria-label={p.label}
                onValueChange={([v]) => setWeights((w) => rebalance(w, p.key, v))}
              />
            </div>
          ))}
          <div className="flex items-center justify-between border-t pt-3 text-sm">
            <span className="text-muted-foreground">Task profile for cost</span>
            <ProfileSelector />
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      <div className="space-y-4">
        <AnimatePresence mode="popLayout">
          {winner && (
            <motion.div
              key={winner.model.id}
              layout
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.25 }}
            >
              <Card className="border-emerald-300/60 dark:border-emerald-500/30">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="flex items-center gap-2 text-xl">
                      <Trophy className="h-5 w-5 text-amber-500" />
                      <Link
                        href={`/models/${winner.model.id}`}
                        className="hover:underline"
                      >
                        {winner.model.name}
                      </Link>
                    </CardTitle>
                    <Badge variant="success" className="text-sm">
                      Score {winner.score.toFixed(1)}
                    </Badge>
                  </div>
                  <CardDescription>
                    Recommended model · {winner.model.developer}
                    {anyPlaceholder && <EstimatedBadge className="ml-2" />}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm font-medium">Why it won</p>
                  <ul className="space-y-1.5 text-sm text-muted-foreground">
                    {explanation.map((r) => (
                      <li key={r} className="flex gap-2">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-emerald-500" />
                        {r}
                      </li>
                    ))}
                  </ul>
                  {runnerUp && (
                    <div className="flex items-center justify-between rounded-md border bg-muted/40 px-3 py-2 text-sm">
                      <span className="inline-flex items-center gap-2">
                        <Medal className="h-4 w-4 text-muted-foreground" />
                        Runner-up:{" "}
                        <Link
                          href={`/models/${runnerUp.model.id}`}
                          className="font-medium hover:underline"
                        >
                          {runnerUp.model.name}
                        </Link>
                      </span>
                      <span className="tabular-nums text-muted-foreground">
                        {runnerUp.score.toFixed(1)}
                      </span>
                    </div>
                  )}
                  <Button asChild variant="outline" size="sm" className="w-full">
                    <Link
                      href={`/compare?models=${winner.model.id},${runnerUp?.model.id ?? ""}`}
                    >
                      Compare winner vs runner-up
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Full ranking */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Full ranking</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-1.5">
              {ranked.map((r, i) => (
                <motion.li
                  key={r.model.id}
                  layout
                  transition={{ type: "spring", stiffness: 350, damping: 30 }}
                  className="flex items-center gap-3 text-sm"
                >
                  <span className="w-5 text-right text-xs tabular-nums text-muted-foreground">
                    {i + 1}
                  </span>
                  <Link
                    href={`/models/${r.model.id}`}
                    className="w-44 truncate hover:underline"
                  >
                    {r.model.name}
                  </Link>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <motion.div
                      className="h-full rounded-full bg-primary/60"
                      animate={{ width: `${r.score}%` }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                  <span className="w-12 text-right tabular-nums text-muted-foreground">
                    {r.score.toFixed(1)}
                  </span>
                </motion.li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
