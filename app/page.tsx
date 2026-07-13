import type { Metadata } from "next";
import { Suspense } from "react";
import { CalendarDays, Database } from "lucide-react";
import { HighlightCards } from "@/components/highlight-cards";
import { ModelsTable } from "@/components/models-table";
import { CostCalculator } from "@/components/cost-calculator";
import { RecentlyViewed } from "@/components/recently-viewed";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { lastUpdated, models } from "@/lib/data";

export const metadata: Metadata = { title: "Dashboard" };

function TableSkeleton() {
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-9 w-24" />
        <Skeleton className="ml-auto h-9 w-24" />
      </div>
      <Skeleton className="h-[480px] w-full" />
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="container space-y-10 py-10">
      {/* Hero */}
      <section className="mx-auto max-w-3xl space-y-4 text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Find the Best AI Model for Your Agent
        </h1>
        <p className="text-balance text-muted-foreground">
          Rankings compare open agentic models on five parameters: tool-calling
          accuracy (BFCL), reliability across multi-turn work (BFCL + τ²-bench),
          output speed, deployment footprint, and the real metric that matters —
          cost per <em>successful</em> task, which penalizes models that fail and
          force retries.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Badge variant="outline" className="gap-1.5 py-1">
            <CalendarDays className="h-3.5 w-3.5" /> Last updated {lastUpdated}
          </Badge>
          <Badge variant="outline" className="gap-1.5 py-1">
            <Database className="h-3.5 w-3.5" /> {models.length} models tracked
          </Badge>
        </div>
      </section>

      {/* Superlative cards */}
      <section aria-label="Highlights">
        <HighlightCards />
      </section>

      <RecentlyViewed />

      {/* Cost calculator */}
      <section aria-label="Cost calculator">
        <CostCalculator />
      </section>

      {/* Main table */}
      <section aria-label="Model comparison table" className="space-y-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">All models</h2>
          <p className="text-sm text-muted-foreground">
            Sort, filter, and select up to five models to compare side by side.
          </p>
        </div>
        <Suspense fallback={<TableSkeleton />}>
          <ModelsTable />
        </Suspense>
      </section>
    </div>
  );
}
