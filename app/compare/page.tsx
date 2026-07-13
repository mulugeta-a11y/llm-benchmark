import type { Metadata } from "next";
import { Suspense } from "react";
import { CompareView } from "@/components/compare-view";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Compare Models" };

export default function ComparePage() {
  return (
    <div className="container space-y-6 py-10">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Compare models</h1>
        <p className="mt-1 text-muted-foreground">
          Side-by-side comparison of 2–5 models. Best values are highlighted in
          green, worst in red. Share or export the result.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <CompareView />
      </Suspense>
    </div>
  );
}
