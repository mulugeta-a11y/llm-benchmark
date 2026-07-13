import type { Metadata } from "next";
import { DecisionAssistant } from "@/components/decision-assistant";

export const metadata: Metadata = { title: "Decision Assistant" };

export default function AssistantPage() {
  return (
    <div className="container space-y-6 py-10">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Recommend a model</h1>
        <p className="mt-1 max-w-2xl text-muted-foreground">
          Tell us what matters for your agent. We normalize every metric across
          the field, weight it by your priorities, and rank all models. Metrics
          without public data are skipped and weights renormalized.
        </p>
      </div>
      <DecisionAssistant />
    </div>
  );
}
