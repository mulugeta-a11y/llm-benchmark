import raw from "@/agentic_models_research_v2.json";
import type { Dataset, Model, TaskProfile } from "@/types/model";

/**
 * The single source of truth: agentic_models_research_v2.json at the project
 * root. Every card, table, chart, calculator and page derives from this
 * import — edit the JSON and the whole app updates (instantly in `npm run
 * dev`; after a rebuild in production).
 */
export const dataset = raw as unknown as Dataset;

export const models: Model[] = dataset.models;
export const taskProfiles: TaskProfile[] = dataset.task_profiles;
export const lastUpdated: string = dataset.last_updated;
export const schemaVersion: string = dataset.schema_version;
export const parameterDefs = dataset.parameters;

export function getModel(id: string): Model | undefined {
  return models.find((m) => m.id === id);
}

export const modelIds = models.map((m) => m.id);
