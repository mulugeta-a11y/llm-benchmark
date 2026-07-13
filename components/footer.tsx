import { lastUpdated, models, schemaVersion } from "@/lib/data";

export function Footer() {
  return (
    <footer className="no-print border-t py-8">
      <div className="container flex flex-col items-center justify-between gap-2 text-center text-sm text-muted-foreground sm:flex-row sm:text-left">
        <p>
          Agentic Model Explorer · {models.length} models · dataset v
          {schemaVersion} · updated {lastUpdated}
        </p>
        <p>Benchmark sources and formulas are documented on the Methodology page.</p>
      </div>
    </footer>
  );
}
