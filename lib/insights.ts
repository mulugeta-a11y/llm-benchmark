import type { Model, TaskProfile } from "@/types/model";
import { models } from "@/lib/data";
import { HARDWARE_ORDER, costPerSuccessfulTask } from "@/lib/metrics";

export interface Insights {
  strengths: string[];
  weaknesses: string[];
}

/** Percentile rank (0–1) of a value in a series; higher = better position. */
function percentile(
  value: number | null,
  series: Array<number | null>,
  lowerBetter = false
): number | null {
  if (value == null) return null;
  const defined = series.filter((v): v is number => v != null);
  if (defined.length < 2) return null;
  const below = defined.filter((v) =>
    lowerBetter ? v > value : v < value
  ).length;
  return below / (defined.length - 1);
}

/** Data-derived strengths and weaknesses relative to the whole field. */
export function computeInsights(model: Model, profile: TaskProfile): Insights {
  const strengths: string[] = [];
  const weaknesses: string[] = [];

  const costSeries = models.map((m) => costPerSuccessfulTask(m, profile));
  const cost = costPerSuccessfulTask(model, profile);
  const tc = model.tool_calling_accuracy?.value ?? null;
  const rel = model.reliability?.value ?? null;
  const speed = model.speed?.value ?? null;

  const checks: Array<{
    p: number | null;
    strong: string;
    weak: string;
  }> = [
    {
      p: percentile(tc, models.map((m) => m.tool_calling_accuracy?.value ?? null)),
      strong:
        tc != null
          ? `Tool calling accuracy of ${tc.toFixed(1)}% is among the best in the field`
          : "",
      weak:
        tc != null
          ? `Tool calling accuracy of ${tc.toFixed(1)}% trails most tracked models`
          : "",
    },
    {
      p: percentile(rel, models.map((m) => m.reliability?.value ?? null)),
      strong:
        rel != null
          ? `High reliability (${rel.toFixed(1)}%) means fewer failed agent runs`
          : "",
      weak:
        rel != null
          ? `Lower reliability (${rel.toFixed(1)}%) inflates real-world cost through retries`
          : "",
    },
    {
      p: percentile(speed, models.map((m) => m.speed?.value ?? null)),
      strong:
        speed != null
          ? `Fast generation at ${Math.round(speed)} tok/s keeps long agent loops responsive`
          : "",
      weak:
        speed != null
          ? `Throughput of ${Math.round(speed)} tok/s is on the slow side for long agent loops`
          : "",
    },
    {
      p: percentile(cost, costSeries, true),
      strong:
        cost != null
          ? `Excellent economics: $${cost.toFixed(3)} per successful ${profile.id} task`
          : "",
      weak:
        cost != null
          ? `Expensive per successful ${profile.id} task ($${cost.toFixed(3)})`
          : "",
    },
    {
      p: percentile(
        HARDWARE_ORDER[model.deployment_footprint.min_hardware],
        models.map((m) => HARDWARE_ORDER[m.deployment_footprint.min_hardware]),
        true
      ),
      strong: "Small deployment footprint — self-hosting is comparatively easy",
      weak: "Heavy deployment footprint — needs serious infrastructure to self-host",
    },
  ];

  for (const c of checks) {
    if (c.p == null) continue;
    if (c.p >= 0.7 && c.strong) strengths.push(c.strong);
    else if (c.p <= 0.3 && c.weak) weaknesses.push(c.weak);
  }

  // Licensing / provenance notes.
  const fp = model.deployment_footprint;
  if (fp.open_weights && fp.commercial_use) {
    strengths.push(`Open weights under ${fp.license} with commercial use allowed`);
  }
  if (fp.commercial_use == null) {
    weaknesses.push("Commercial-use terms unverified — check the license before shipping");
  }
  if (fp.license.toLowerCase().includes("verify")) {
    weaknesses.push("License details still need verification against the model card");
  }
  if (fp.license.toLowerCase().includes("restriction")) {
    weaknesses.push("License carries usage restrictions");
  }
  if (model.reliability.components_available < 3) {
    weaknesses.push(
      `Reliability is based on only ${model.reliability.components_available} of 3 benchmark components`
    );
  }

  return { strengths, weaknesses };
}
