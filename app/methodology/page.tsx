import type { Metadata } from "next";
import { ExternalLink } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { lastUpdated, parameterDefs, taskProfiles } from "@/lib/data";

export const metadata: Metadata = { title: "Methodology" };

function SourceLinks({ sources }: { sources: string[] }) {
  return (
    <ul className="mt-3 space-y-1 text-sm">
      {sources.map((s) => (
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
  );
}

export default function MethodologyPage() {
  const p = parameterDefs;
  return (
    <div className="container max-w-3xl space-y-6 py-10">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Methodology</h1>
        <p className="mt-2 text-muted-foreground">
          The five parameters behind every ranking on this site, how each is
          computed, and where the numbers come from. Dataset last updated{" "}
          {lastUpdated}.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tool Calling Accuracy</CardTitle>
          <CardDescription>
            Can the model invoke functions correctly on the first try?
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm leading-relaxed text-muted-foreground">
          <p>
            The mean of two Berkeley Function-Calling Leaderboard (BFCL) scores:
            the <strong className="text-foreground">overall accuracy</strong> across
            single and parallel calls, and{" "}
            <strong className="text-foreground">parameter match</strong> — whether
            the model fills arguments with the right values. Formula:{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
              {p.tool_calling_accuracy.compute}
            </code>
            . Higher is better, on a 0–100% scale.
          </p>
          <SourceLinks sources={[p.tool_calling_accuracy.source!]} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Reliability</CardTitle>
          <CardDescription>
            Does the model keep working across a whole multi-step task?
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm leading-relaxed text-muted-foreground">
          <p>
            The mean of up to three components:{" "}
            <strong className="text-foreground">BFCL multi-turn</strong> (sustained
            correctness over conversation turns),{" "}
            <strong className="text-foreground">BFCL irrelevance</strong> (knowing
            when <em>not</em> to call a tool), and{" "}
            <strong className="text-foreground">τ²-bench pass^4</strong> (the
            probability a task succeeds four times in a row — a strict
            consistency test). When a component has no public data it is skipped
            rather than counted as zero; each model page shows how many
            components were available.
          </p>
          <SourceLinks sources={p.reliability.sources!} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Speed</CardTitle>
          <CardDescription>Output tokens per second</CardDescription>
        </CardHeader>
        <CardContent className="text-sm leading-relaxed text-muted-foreground">
          <p>
            Median output throughput measured across hosting providers. Agent
            loops multiply latency: a model generating at 40 tok/s can make a
            40-call agent feel an order of magnitude slower than one at 120
            tok/s.
          </p>
          <SourceLinks sources={p.speed.sources!} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Cost per Successful Task</CardTitle>
          <CardDescription>The number that actually hits your bill</CardDescription>
        </CardHeader>
        <CardContent className="text-sm leading-relaxed text-muted-foreground">
          <p>
            Raw token pricing is misleading for agents, because failed runs get
            retried. We compute the expected cost of one{" "}
            <em>successful</em> task:
          </p>
          <pre className="mt-3 overflow-x-auto rounded-lg bg-muted p-3 font-mono text-xs text-foreground">
            {`cost = (in_tok/1M × input_price + out_tok/1M × output_price)
       ÷ (reliability / 100)`}
          </pre>
          <p className="mt-3">
            Token counts come from the selected task profile:
          </p>
          <ul className="mt-2 space-y-1">
            {taskProfiles.map((tp) => (
              <li key={tp.id}>
                <strong className="text-foreground">{tp.label}</strong> —{" "}
                {tp.in_tok.toLocaleString()} input / {tp.out_tok.toLocaleString()}{" "}
                output tokens
              </li>
            ))}
          </ul>
          <p className="mt-3">
            This value is derived in the app from pricing and reliability — it is
            never stored in the dataset. Lower is better.
          </p>
          <SourceLinks sources={p.cost_per_successful_task.sources!} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Deployment Footprint</CardTitle>
          <CardDescription>What it takes to run the model yourself</CardDescription>
        </CardHeader>
        <CardContent className="text-sm leading-relaxed text-muted-foreground">
          <p>
            Total and active parameter counts, dense vs mixture-of-experts
            architecture, capability tier (frontier / mid / small), the minimum
            hardware needed to self-host (from a single 24 GB GPU up to a
            multi-node cluster), license, open-weights status and commercial-use
            terms. Sourced from{" "}
            <strong className="text-foreground">HuggingFace model cards</strong>.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Data transparency</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm leading-relaxed text-muted-foreground">
          <p>
            <Badge variant="estimated" className="mr-1.5 align-middle">
              Estimated
            </Badge>
            marks a value that has not yet been verified against its listed
            source — treat it as indicative rather than exact.
          </p>
          <p>
            <span className="mr-1.5 font-medium text-foreground">—</span> a gray
            dash means no public data exists; missing values are never treated
            as zero and are excluded from means and rankings.
          </p>
          <p>
            Every metric on a model page displays its source URL and retrieval
            date.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
