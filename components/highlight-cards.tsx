"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Zap, DollarSign, ShieldCheck, Wrench, Gem } from "lucide-react";
import { useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { AnimatedNumber } from "@/components/animated-number";
import { EstimatedBadge } from "@/components/metric";
import { useTaskProfile } from "@/hooks/use-task-profile";
import {
  computeSuperlatives,
  costPerSuccessfulTask,
} from "@/lib/metrics";
import type { Model } from "@/types/model";

interface HighlightDef {
  key: string;
  title: string;
  icon: React.ElementType;
  model: Model | null;
  value: number | null;
  format: (v: number) => string;
  placeholder: boolean;
  note: string;
}

export function HighlightCards() {
  const { profile } = useTaskProfile();

  const cards = useMemo<HighlightDef[]>(() => {
    const s = computeSuperlatives(profile);
    return [
      {
        key: "fastest",
        title: "Fastest",
        icon: Zap,
        model: s.fastest,
        value: s.fastest?.speed.value ?? null,
        format: (v) => `${Math.round(v)} tok/s`,
        placeholder: s.fastest?.speed.placeholder ?? false,
        note: "Median output throughput",
      },
      {
        key: "cheapest",
        title: "Cheapest",
        icon: DollarSign,
        model: s.cheapest,
        value: s.cheapest ? costPerSuccessfulTask(s.cheapest, profile) : null,
        format: (v) => `$${v.toFixed(3)}`,
        placeholder:
          (s.cheapest?.pricing.placeholder || s.cheapest?.reliability.placeholder) ??
          false,
        note: "Cost per successful task",
      },
      {
        key: "reliability",
        title: "Highest reliability",
        icon: ShieldCheck,
        model: s.mostReliable,
        value: s.mostReliable?.reliability.value ?? null,
        format: (v) => `${v.toFixed(1)}%`,
        placeholder: s.mostReliable?.reliability.placeholder ?? false,
        note: "Multi-turn + irrelevance + τ²",
      },
      {
        key: "tool",
        title: "Best tool calling",
        icon: Wrench,
        model: s.bestToolCalling,
        value: s.bestToolCalling?.tool_calling_accuracy.value ?? null,
        format: (v) => `${v.toFixed(1)}%`,
        placeholder: s.bestToolCalling?.tool_calling_accuracy.placeholder ?? false,
        note: "BFCL overall + param match",
      },
      {
        key: "value",
        title: "Best value",
        icon: Gem,
        model: s.bestValue,
        value: s.bestValue ? costPerSuccessfulTask(s.bestValue, profile) : null,
        format: (v) => `$${v.toFixed(3)}`,
        placeholder:
          (s.bestValue?.pricing.placeholder || s.bestValue?.reliability.placeholder) ??
          false,
        note: "Reliability per dollar",
      },
    ];
  }, [profile]);

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
      {cards.map((c, i) => (
        <motion.div
          key={c.key}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 * i, duration: 0.35, ease: "easeOut" }}
        >
          <Link href={c.model ? `/models/${c.model.id}` : "#"} className="block h-full">
            <Card className="group h-full transition-all hover:-translate-y-0.5 hover:shadow-md">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  <c.icon className="h-3.5 w-3.5" aria-hidden />
                  {c.title}
                </div>
                <div className="mt-2 truncate text-sm font-semibold group-hover:underline">
                  {c.model?.name ?? "—"}
                </div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="text-xl font-bold tabular-nums tracking-tight">
                    {c.value != null ? (
                      <AnimatedNumber value={c.value} format={c.format} />
                    ) : (
                      <span className="text-muted-foreground/60">—</span>
                    )}
                  </span>
                  {c.placeholder && <EstimatedBadge />}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{c.note}</p>
              </CardContent>
            </Card>
          </Link>
        </motion.div>
      ))}
    </div>
  );
}
