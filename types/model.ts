/**
 * Strong types generated from agentic_models_research_v2.json (schema_version 2.0).
 * null = no public data (render as gray dash, never 0).
 * placeholder = true → value is an unverified estimate; show "Estimated" badge.
 */

export type Architecture = "dense" | "moe";
export type Tier = "frontier" | "mid" | "small";
export type MinHardware =
  | "single_gpu_24gb"
  | "single_gpu_80gb"
  | "single_node_8x80gb"
  | "multi_node";

export interface MetricProvenance {
  placeholder: boolean;
  source_url: string | null;
  retrieved: string | null;
  notes?: string;
}

export interface ToolCallingAccuracy extends MetricProvenance {
  value: number | null;
  raw?: {
    bfcl_overall: number | null;
    bfcl_param_match: number | null;
    [component: string]: number | null;
  };
}

export interface Reliability extends MetricProvenance {
  value: number | null;
  components_available: number;
  raw: {
    bfcl_multi_turn: number | null;
    bfcl_irrelevance: number | null;
    tau2_pass4: number | null;
  };
}

export interface Pricing extends MetricProvenance {
  price_input_mtok: number;
  price_output_mtok: number;
}

export interface DeploymentFootprint {
  params_total_b: number | null;
  params_active_b: number | null;
  architecture: Architecture;
  tier: Tier;
  min_hardware: MinHardware;
  license: string;
  open_weights: boolean;
  commercial_use: boolean | null;
  context_window_k?: number | null;
}

export interface Speed extends MetricProvenance {
  value: number | null;
}

export interface Model {
  id: string;
  name: string;
  developer: string;
  tier_group?: Tier;
  tool_calling_accuracy: ToolCallingAccuracy;
  reliability: Reliability;
  pricing: Pricing;
  deployment_footprint: DeploymentFootprint;
  speed: Speed;
}

export interface TaskProfile {
  id: "light" | "standard" | "long";
  label: string;
  in_tok: number;
  out_tok: number;
}

export interface ParameterDefinition {
  type: string;
  range?: [number, number];
  decimals?: number;
  direction: "higher_better" | "lower_better" | "n/a";
  compute?: string;
  derived?: boolean;
  note?: string;
  components?: string[];
  source?: string;
  sources?: string[];
  fields?: Record<string, unknown>;
}

export interface Dataset {
  $doc: string;
  schema_version: string;
  last_updated: string;
  parameters: Record<string, ParameterDefinition>;
  task_profiles: TaskProfile[];
  models: Model[];
  research_notes?: Record<string, unknown>;
}

export type TaskProfileId = TaskProfile["id"];

/** Priority weights for the Decision Assistant (each 0–100, normalized). */
export interface PriorityWeights {
  cost: number;
  reliability: number;
  speed: number;
  toolCalling: number;
  footprint: number;
}
