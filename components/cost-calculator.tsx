"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { useMemo } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AnimatedNumber } from "@/components/animated-number";
import { EstimatedBadge } from "@/components/metric";
import { ProfileSelector } from "@/components/profile-selector";
import { useTaskProfile } from "@/hooks/use-task-profile";
import { models } from "@/lib/data";
import { costPerSuccessfulTask } from "@/lib/metrics";

/**
 * Interactive cost calculator: pick a task profile, every model's
 * Cost per Successful Task recalculates instantly with animation.
 */
export function CostCalculator() {
  const { profile } = useTaskProfile();

  const ranked = useMemo(() => {
    return models
      .map((m) => ({ model: m, cost: costPerSuccessfulTask(m, profile) }))
      .filter((x): x is { model: (typeof models)[number]; cost: number } => x.cost != null)
      .sort((a, b) => a.cost - b.cost);
  }, [profile]);

  const maxCost = ranked.length ? ranked[ranked.length - 1].cost : 1;

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-4 space-y-0">
        <div className="space-y-1.5">
          <CardTitle className="text-lg">Cost per Successful Task</CardTitle>
          <CardDescription>
            ((in_tok/1M) × input price + (out_tok/1M) × output price) ÷ reliability —
            failed attempts make unreliable models effectively more expensive.
          </CardDescription>
          <p className="text-xs text-muted-foreground">
            {profile.label}: {profile.in_tok.toLocaleString()} input /{" "}
            {profile.out_tok.toLocaleString()} output tokens
          </p>
        </div>
        <ProfileSelector />
      </CardHeader>
      <CardContent>
        <ol className="space-y-2">
          {ranked.map(({ model, cost }, i) => (
            <li key={model.id} className="flex items-center gap-3">
              <span className="w-5 shrink-0 text-right text-xs tabular-nums text-muted-foreground">
                {i + 1}
              </span>
              <Link
                href={`/models/${model.id}`}
                className="w-40 shrink-0 truncate text-sm hover:underline sm:w-48"
              >
                {model.name}
              </Link>
              <div className="relative h-5 flex-1 overflow-hidden rounded-sm bg-muted">
                <motion.div
                  className="absolute inset-y-0 left-0 rounded-sm bg-primary/70"
                  initial={false}
                  animate={{ width: `${Math.max(2, (cost / maxCost) * 100)}%` }}
                  transition={{ type: "spring", stiffness: 200, damping: 28 }}
                />
              </div>
              <span className="inline-flex w-24 shrink-0 items-center justify-end gap-1 text-sm font-medium tabular-nums">
                <AnimatedNumber value={cost} format={(v) => `$${v.toFixed(3)}`} />
              </span>
              <span className="hidden w-16 shrink-0 sm:block">
                {(model.pricing.placeholder || model.reliability.placeholder) && (
                  <EstimatedBadge />
                )}
              </span>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
