"use client";

import Link from "next/link";
import { useMemo } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  GitCompareArrows,
  XCircle,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AnimatedNumber } from "@/components/animated-number";
import { EstimatedBadge, NullDash, SourceInfo } from "@/components/metric";
import { FavoriteButton } from "@/components/favorite-button";
import { ProfileSelector } from "@/components/profile-selector";
import { useRecordView } from "@/hooks/use-recently-viewed";
import { useTaskProfile } from "@/hooks/use-task-profile";
import { parameterDefs, taskProfiles } from "@/lib/data";
import { computeInsights } from "@/lib/insights";
import {
  ARCHITECTURE_LABELS,
  HARDWARE_LABELS,
  TIER_LABELS,
  costPerSuccessfulTask,
  rawTaskCost,
} from "@/lib/metrics";
import type { Model } from "@/types/model";

function RawRow({ label, value }: { label: string; value: number | null }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="tabular-nums">
        {value == null ? <NullDash /> : `${value.toFixed(1)}%`}
      </span>
    </div>
  );
}

function FactRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{children}</span>
    </div>
  );
}

export function ModelDetail({ model }: { model: Model }) {
  useRecordView(model.id);
  const { profile } = useTaskProfile();
  const insights = useMemo(
    () => computeInsights(model, profile),
    [model, profile]
  );
  const fp = model.deployment_footprint;
  const cost = costPerSuccessfulTask(model, profile);

  const toolSources = parameterDefs.tool_calling_accuracy?.source
    ? [parameterDefs.tool_calling_accuracy.source]
    : [];
  const relSources = parameterDefs.reliability?.sources ?? [];
  const speedSources = parameterDefs.speed?.sources ?? [];
  const costSources = parameterDefs.cost_per_successful_task?.sources ?? [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="space-y-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> All models
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-3xl font-bold tracking-tight">{model.name}</h1>
              <FavoriteButton id={model.id} />
            </div>
            <p className="mt-1 text-muted-foreground">
              by {model.developer} ·{" "}
              <Badge variant="secondary" className="align-middle font-normal">
                {TIER_LABELS[fp.tier]}
              </Badge>{" "}
              <Badge variant="secondary" className="align-middle font-normal">
                {ARCHITECTURE_LABELS[fp.architecture]}
              </Badge>{" "}
              {fp.open_weights && (
                <Badge variant="success" className="align-middle font-normal">
                  Open weights
                </Badge>
              )}
            </p>
          </div>
          <Button asChild variant="outline" className="gap-1.5">
            <Link href={`/compare?models=${model.id}`}>
              <GitCompareArrows className="h-4 w-4" /> Compare with…
            </Link>
          </Button>
        </div>
      </div>

      {/* Key metrics */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: "Tool calling",
            value:
              model.tool_calling_accuracy.value != null
                ? `${model.tool_calling_accuracy.value.toFixed(1)}%`
                : null,
            placeholder: model.tool_calling_accuracy.placeholder,
          },
          {
            label: "Reliability",
            value:
              model.reliability.value != null
                ? `${model.reliability.value.toFixed(1)}%`
                : null,
            placeholder: model.reliability.placeholder,
          },
          {
            label: "Speed",
            value:
              model.speed.value != null
                ? `${Math.round(model.speed.value)} tok/s`
                : null,
            placeholder: model.speed.placeholder,
          },
          {
            label: `Cost / task (${profile.id})`,
            value: cost != null ? `$${cost.toFixed(3)}` : null,
            placeholder: model.pricing.placeholder || model.reliability.placeholder,
          },
        ].map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {kpi.label}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-2xl font-bold tabular-nums tracking-tight">
                {kpi.value ?? <NullDash />}
                {kpi.placeholder && <EstimatedBadge />}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Tool calling */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              Tool calling accuracy
              {model.tool_calling_accuracy.placeholder && (
                <EstimatedBadge className="ml-2" />
              )}
            </CardTitle>
            <CardDescription>
              mean(BFCL overall, BFCL parameter match)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <RawRow
              label="BFCL overall"
              value={model.tool_calling_accuracy.raw?.bfcl_overall ?? null}
            />
            <RawRow
              label="BFCL parameter match"
              value={model.tool_calling_accuracy.raw?.bfcl_param_match ?? null}
            />
            <div className="border-t pt-2">
              <SourceInfo
                provenance={model.tool_calling_accuracy}
                fallbackSources={toolSources}
              />
            </div>
          </CardContent>
        </Card>

        {/* Reliability */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              Reliability
              {model.reliability.placeholder && <EstimatedBadge className="ml-2" />}
            </CardTitle>
            <CardDescription>
              Mean of available components ({model.reliability.components_available}
              /3 available; nulls skipped)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <RawRow label="BFCL multi-turn" value={model.reliability.raw.bfcl_multi_turn} />
            <RawRow label="BFCL irrelevance" value={model.reliability.raw.bfcl_irrelevance} />
            <RawRow label="τ²-bench pass^4" value={model.reliability.raw.tau2_pass4} />
            <div className="border-t pt-2">
              <SourceInfo provenance={model.reliability} fallbackSources={relSources} />
            </div>
          </CardContent>
        </Card>

        {/* Pricing + calculated costs */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">
                  Pricing &amp; calculated costs
                  {model.pricing.placeholder && <EstimatedBadge className="ml-2" />}
                </CardTitle>
                <CardDescription className="mt-1">
                  Cost per successful task = token cost ÷ reliability
                </CardDescription>
              </div>
              <ProfileSelector />
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            <FactRow label="Input price">
              <span className="tabular-nums">
                ${model.pricing.price_input_mtok.toFixed(2)} / Mtok
              </span>
            </FactRow>
            <FactRow label="Output price">
              <span className="tabular-nums">
                ${model.pricing.price_output_mtok.toFixed(2)} / Mtok
              </span>
            </FactRow>
            <div className="space-y-2 border-t pt-2">
              {taskProfiles.map((p) => {
                const c = costPerSuccessfulTask(model, p);
                const raw = rawTaskCost(model, p);
                const active = p.id === profile.id;
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between rounded-md px-2 py-1.5 text-sm ${
                      active ? "bg-muted font-medium" : ""
                    }`}
                  >
                    <span className={active ? "" : "text-muted-foreground"}>
                      {p.label}
                    </span>
                    <span className="tabular-nums">
                      {c != null ? (
                        <AnimatedNumber value={c} format={(v) => `$${v.toFixed(3)}`} />
                      ) : (
                        <NullDash />
                      )}
                      {raw != null && c != null && (
                        <span className="ml-2 text-xs text-muted-foreground">
                          (raw ${raw.toFixed(3)})
                        </span>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="border-t pt-2">
              <SourceInfo provenance={model.pricing} fallbackSources={costSources} />
            </div>
          </CardContent>
        </Card>

        {/* Speed */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              Speed
              {model.speed.placeholder && <EstimatedBadge className="ml-2" />}
            </CardTitle>
            <CardDescription>Median output throughput across providers</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <FactRow label="Throughput">
              <span className="tabular-nums">
                {model.speed.value != null ? (
                  `${Math.round(model.speed.value)} tok/s`
                ) : (
                  <NullDash />
                )}
              </span>
            </FactRow>
            <div className="border-t pt-2">
              <SourceInfo provenance={model.speed} fallbackSources={speedSources} />
            </div>
          </CardContent>
        </Card>

        {/* Deployment footprint */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Deployment footprint</CardTitle>
            <CardDescription>From HuggingFace model cards</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <FactRow label="Total parameters">
              {fp.params_total_b != null ? `${fp.params_total_b}B` : <NullDash />}
            </FactRow>
            <FactRow label="Active parameters">
              {fp.params_active_b != null ? `${fp.params_active_b}B` : <NullDash />}
            </FactRow>
            <FactRow label="Architecture">
              {ARCHITECTURE_LABELS[fp.architecture]}
            </FactRow>
            <FactRow label="Tier">{TIER_LABELS[fp.tier]}</FactRow>
            <FactRow label="Minimum hardware">
              {HARDWARE_LABELS[fp.min_hardware]}
            </FactRow>
          </CardContent>
        </Card>

        {/* Licensing */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Licensing</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <FactRow label="License">{fp.license}</FactRow>
            <FactRow label="Open weights">
              {fp.open_weights ? (
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" /> Yes
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-red-500">
                  <XCircle className="h-4 w-4" /> No
                </span>
              )}
            </FactRow>
            <FactRow label="Commercial use">
              {fp.commercial_use == null ? (
                <NullDash />
              ) : fp.commercial_use ? (
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" /> Yes
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-red-500">
                  <XCircle className="h-4 w-4" /> No
                </span>
              )}
            </FactRow>
          </CardContent>
        </Card>
      </div>

      {/* Strengths & weaknesses */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-emerald-600 dark:text-emerald-400">
              Strengths
            </CardTitle>
          </CardHeader>
          <CardContent>
            {insights.strengths.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No standout strengths versus the tracked field.
              </p>
            ) : (
              <ul className="space-y-2 text-sm">
                {insights.strengths.map((s) => (
                  <li key={s} className="flex gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    {s}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-red-600 dark:text-red-400">
              Weaknesses
            </CardTitle>
          </CardHeader>
          <CardContent>
            {insights.weaknesses.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No notable weaknesses versus the tracked field.
              </p>
            ) : (
              <ul className="space-y-2 text-sm">
                {insights.weaknesses.map((w) => (
                  <li key={w} className="flex gap-2">
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                    {w}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Benchmark sources */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Original benchmark sources</CardTitle>
          <CardDescription>
            Where each metric comes from — see the{" "}
            <Link href="/methodology" className="underline underline-offset-2">
              methodology page
            </Link>{" "}
            for details.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-2 text-sm sm:grid-cols-2">
            {Array.from(
              new Set([...toolSources, ...relSources, ...speedSources, ...costSources])
            ).map((s) => (
              <li key={s}>
                <a
                  href={s}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  {s.replace(/^https?:\/\//, "")}
                </a>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </motion.div>
  );
}
