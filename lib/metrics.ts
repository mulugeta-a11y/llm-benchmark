import type {
  MinHardware,
  Model,
  PriorityWeights,
  TaskProfile,
  Tier,
} from "@/types/model";
import { models, taskProfiles } from "@/lib/data";

/* ------------------------------------------------------------------ */
/* Cost per successful task                                            */
/* ------------------------------------------------------------------ */

/**
 * Formula from the dataset (parameters.cost_per_successful_task.compute):
 * ((profile.in_tok/1e6)*price_input_mtok + (profile.out_tok/1e6)*price_output_mtok) / (reliability/100)
 */
export function costPerSuccessfulTask(
  model: Model,
  profile: TaskProfile
): number | null {
  const { price_input_mtok, price_output_mtok } = model.pricing;
  const reliability = model.reliability?.value;
  if (
    price_input_mtok == null ||
    price_output_mtok == null ||
    reliability == null ||
    reliability <= 0
  ) {
    return null;
  }
  const rawCost =
    (profile.in_tok / 1e6) * price_input_mtok +
    (profile.out_tok / 1e6) * price_output_mtok;
  return rawCost / (reliability / 100);
}

/** Raw per-task cost before dividing by reliability. */
export function rawTaskCost(model: Model, profile: TaskProfile): number | null {
  const { price_input_mtok, price_output_mtok } = model.pricing;
  if (price_input_mtok == null || price_output_mtok == null) return null;
  return (
    (profile.in_tok / 1e6) * price_input_mtok +
    (profile.out_tok / 1e6) * price_output_mtok
  );
}

export function getProfile(id: string): TaskProfile {
  return taskProfiles.find((p) => p.id === id) ?? taskProfiles[1];
}

/* ------------------------------------------------------------------ */
/* Formatting                                                          */
/* ------------------------------------------------------------------ */

export function formatUsd(value: number | null, decimals = 3): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return `$${value.toFixed(decimals)}`;
}

export function formatPercent(value: number | null, decimals = 1): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return `${value.toFixed(decimals)}%`;
}

export function formatSpeed(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return `${Math.round(value)} tok/s`;
}

export function formatParams(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return `${value}B`;
}

export const HARDWARE_LABELS: Record<MinHardware, string> = {
  single_gpu_24gb: "Single GPU (24 GB)",
  single_gpu_80gb: "Single GPU (80 GB)",
  single_node_8x80gb: "Single node (8×80 GB)",
  multi_node: "Multi-node cluster",
};

export const HARDWARE_ORDER: Record<MinHardware, number> = {
  single_gpu_24gb: 0,
  single_gpu_80gb: 1,
  single_node_8x80gb: 2,
  multi_node: 3,
};

export const TIER_LABELS: Record<Tier, string> = {
  frontier: "Frontier",
  mid: "Mid",
  small: "Small",
};

export const ARCHITECTURE_LABELS: Record<string, string> = {
  dense: "Dense",
  moe: "MoE",
};

/* ------------------------------------------------------------------ */
/* Superlatives (highlight cards)                                      */
/* ------------------------------------------------------------------ */

function maxBy(list: Model[], fn: (m: Model) => number | null): Model | null {
  let best: Model | null = null;
  let bestV = -Infinity;
  for (const m of list) {
    const v = fn(m);
    if (v != null && v > bestV) {
      bestV = v;
      best = m;
    }
  }
  return best;
}

function minBy(list: Model[], fn: (m: Model) => number | null): Model | null {
  let best: Model | null = null;
  let bestV = Infinity;
  for (const m of list) {
    const v = fn(m);
    if (v != null && v < bestV) {
      bestV = v;
      best = m;
    }
  }
  return best;
}

export interface Superlatives {
  fastest: Model | null;
  cheapest: Model | null;
  mostReliable: Model | null;
  bestToolCalling: Model | null;
  bestValue: Model | null;
}

/**
 * "Cheapest" and "Best value" depend on the selected task profile.
 * Best value = highest reliability per dollar of successful task cost.
 */
export function computeSuperlatives(profile: TaskProfile): Superlatives {
  return {
    fastest: maxBy(models, (m) => m.speed?.value ?? null),
    cheapest: minBy(models, (m) => costPerSuccessfulTask(m, profile)),
    mostReliable: maxBy(models, (m) => m.reliability?.value ?? null),
    bestToolCalling: maxBy(models, (m) => m.tool_calling_accuracy?.value ?? null),
    bestValue: maxBy(models, (m) => {
      const cost = costPerSuccessfulTask(m, profile);
      const rel = m.reliability?.value ?? null;
      if (cost == null || rel == null || cost <= 0) return null;
      return rel / cost;
    }),
  };
}

/* ------------------------------------------------------------------ */
/* Decision assistant: weighted scoring                                */
/* ------------------------------------------------------------------ */

function normalize(
  value: number | null,
  min: number,
  max: number,
  invert = false
): number | null {
  if (value == null || !Number.isFinite(value)) return null;
  if (max === min) return 1;
  const n = (value - min) / (max - min);
  return invert ? 1 - n : n;
}

export interface ScoredModel {
  model: Model;
  score: number;
  /** Normalized 0–1 sub-scores actually used (null = missing data). */
  subscores: {
    cost: number | null;
    reliability: number | null;
    speed: number | null;
    toolCalling: number | null;
    footprint: number | null;
  };
}

/**
 * Weighted score across the five priorities. Missing values are skipped and
 * the remaining weights are renormalized so models aren't scored on data
 * they don't have.
 */
export function scoreModels(
  weights: PriorityWeights,
  profile: TaskProfile
): ScoredModel[] {
  const costs = models.map((m) => costPerSuccessfulTask(m, profile));
  const finiteCosts = costs.filter((c): c is number => c != null);
  const costMin = Math.min(...finiteCosts);
  const costMax = Math.max(...finiteCosts);

  const speeds = models
    .map((m) => m.speed?.value)
    .filter((v): v is number => v != null);
  const speedMin = Math.min(...speeds);
  const speedMax = Math.max(...speeds);

  const rels = models
    .map((m) => m.reliability?.value)
    .filter((v): v is number => v != null);
  const relMin = Math.min(...rels);
  const relMax = Math.max(...rels);

  const tools = models
    .map((m) => m.tool_calling_accuracy?.value)
    .filter((v): v is number => v != null);
  const toolMin = Math.min(...tools);
  const toolMax = Math.max(...tools);

  const scored = models.map((m, i) => {
    const sub = {
      cost: normalize(costs[i], costMin, costMax, true),
      reliability: normalize(m.reliability?.value ?? null, relMin, relMax),
      speed: normalize(m.speed?.value ?? null, speedMin, speedMax),
      toolCalling: normalize(
        m.tool_calling_accuracy?.value ?? null,
        toolMin,
        toolMax
      ),
      // Footprint: smaller hardware requirement = better (0–3 scale inverted).
      footprint: normalize(
        HARDWARE_ORDER[m.deployment_footprint.min_hardware],
        0,
        3,
        true
      ),
    };

    const pairs: Array<[number, number | null]> = [
      [weights.cost, sub.cost],
      [weights.reliability, sub.reliability],
      [weights.speed, sub.speed],
      [weights.toolCalling, sub.toolCalling],
      [weights.footprint, sub.footprint],
    ];

    let weightSum = 0;
    let acc = 0;
    for (const [w, s] of pairs) {
      if (s != null && w > 0) {
        acc += w * s;
        weightSum += w;
      }
    }
    const score = weightSum > 0 ? (acc / weightSum) * 100 : 0;
    return { model: m, score, subscores: sub };
  });

  return scored.sort((a, b) => b.score - a.score);
}

/* ------------------------------------------------------------------ */
/* Compare helpers                                                     */
/* ------------------------------------------------------------------ */

export type Direction = "higher" | "lower";

/** Returns indices of the best and worst defined values in a series. */
export function bestWorst(
  values: Array<number | null>,
  direction: Direction
): { best: number[]; worst: number[] } {
  const defined = values
    .map((v, i) => ({ v, i }))
    .filter((x): x is { v: number; i: number } => x.v != null);
  if (defined.length < 2) return { best: [], worst: [] };
  const vs = defined.map((d) => d.v);
  const max = Math.max(...vs);
  const min = Math.min(...vs);
  if (max === min) return { best: [], worst: [] };
  const bestV = direction === "higher" ? max : min;
  const worstV = direction === "higher" ? min : max;
  return {
    best: defined.filter((d) => d.v === bestV).map((d) => d.i),
    worst: defined.filter((d) => d.v === worstV).map((d) => d.i),
  };
}
