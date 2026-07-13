import type { Model, TaskProfile } from "@/types/model";
import { costPerSuccessfulTask } from "@/lib/metrics";
import { models } from "@/lib/data";

export type TriState = "any" | "yes" | "no";

export interface Filters {
  developers: string[];
  architectures: string[];
  tiers: string[];
  licenses: string[];
  hardware: string[];
  openWeights: TriState;
  commercialUse: TriState;
  speedRange: [number, number];
  reliabilityRange: [number, number];
  costRange: [number, number];
}

export const SPEED_BOUNDS: [number, number] = (() => {
  const v = models.map((m) => m.speed?.value).filter((x): x is number => x != null);
  return [Math.floor(Math.min(...v)), Math.ceil(Math.max(...v))];
})();

export const RELIABILITY_BOUNDS: [number, number] = (() => {
  const v = models
    .map((m) => m.reliability?.value)
    .filter((x): x is number => x != null);
  return [Math.floor(Math.min(...v)), Math.ceil(Math.max(...v))];
})();

export function costBounds(profile: TaskProfile): [number, number] {
  const v = models
    .map((m) => costPerSuccessfulTask(m, profile))
    .filter((x): x is number => x != null);
  if (v.length === 0) return [0, 1];
  return [0, Math.ceil(Math.max(...v) * 100) / 100];
}

export function defaultFilters(profile: TaskProfile): Filters {
  return {
    developers: [],
    architectures: [],
    tiers: [],
    licenses: [],
    hardware: [],
    openWeights: "any",
    commercialUse: "any",
    speedRange: SPEED_BOUNDS,
    reliabilityRange: RELIABILITY_BOUNDS,
    costRange: costBounds(profile),
  };
}

export const ALL_DEVELOPERS = Array.from(
  new Set(models.map((m) => m.developer))
).sort();

export const ALL_LICENSES = Array.from(
  new Set(models.map((m) => m.deployment_footprint.license))
).sort();

function inRange(
  value: number | null,
  [min, max]: [number, number],
  bounds: [number, number]
): boolean {
  // Range untouched → don't exclude nulls.
  if (min <= bounds[0] && max >= bounds[1]) return true;
  if (value == null) return false;
  return value >= min && value <= max;
}

export function countActiveFilters(f: Filters, profile: TaskProfile): number {
  const cb = costBounds(profile);
  let n = 0;
  n += f.developers.length > 0 ? 1 : 0;
  n += f.architectures.length > 0 ? 1 : 0;
  n += f.tiers.length > 0 ? 1 : 0;
  n += f.licenses.length > 0 ? 1 : 0;
  n += f.hardware.length > 0 ? 1 : 0;
  n += f.openWeights !== "any" ? 1 : 0;
  n += f.commercialUse !== "any" ? 1 : 0;
  n +=
    f.speedRange[0] > SPEED_BOUNDS[0] || f.speedRange[1] < SPEED_BOUNDS[1] ? 1 : 0;
  n +=
    f.reliabilityRange[0] > RELIABILITY_BOUNDS[0] ||
    f.reliabilityRange[1] < RELIABILITY_BOUNDS[1]
      ? 1
      : 0;
  n += f.costRange[0] > cb[0] || f.costRange[1] < cb[1] ? 1 : 0;
  return n;
}

export function applyFilters(
  list: Model[],
  f: Filters,
  profile: TaskProfile
): Model[] {
  const cb = costBounds(profile);
  return list.filter((m) => {
    const fp = m.deployment_footprint;
    if (f.developers.length && !f.developers.includes(m.developer)) return false;
    if (f.architectures.length && !f.architectures.includes(fp.architecture))
      return false;
    if (f.tiers.length && !f.tiers.includes(fp.tier)) return false;
    if (f.licenses.length && !f.licenses.includes(fp.license)) return false;
    if (f.hardware.length && !f.hardware.includes(fp.min_hardware)) return false;
    if (f.openWeights !== "any" && fp.open_weights !== (f.openWeights === "yes"))
      return false;
    if (f.commercialUse !== "any") {
      if (fp.commercial_use == null) return false;
      if (fp.commercial_use !== (f.commercialUse === "yes")) return false;
    }
    if (!inRange(m.speed?.value ?? null, f.speedRange, SPEED_BOUNDS)) return false;
    if (
      !inRange(
        m.reliability?.value ?? null,
        f.reliabilityRange,
        RELIABILITY_BOUNDS
      )
    )
      return false;
    if (!inRange(costPerSuccessfulTask(m, profile), f.costRange, cb)) return false;
    return true;
  });
}
