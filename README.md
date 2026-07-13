# Agentic Model Explorer

An interactive decision-making tool for choosing the best AI model for your
agent, driven entirely by a single JSON dataset:
**`agentic_models_research_v2.json`** at the project root.

## Features

- **Dashboard** — hero stats, auto-computed superlative cards (fastest,
  cheapest, most reliable, best tool calling, best value), and an advanced
  comparison table with sorting, fuzzy search, filtering, sticky header,
  pagination, column visibility and CSV export.
- **Cost calculator** — Light / Standard / Long-horizon task profiles;
  Cost per Successful Task recalculates instantly with animated values.
- **Compare** — 2–5 models side by side with best/worst highlighting,
  shareable URLs, copy-to-clipboard and PDF export.
- **Decision Assistant** — weighted priority sliders (always totaling 100%)
  produce a recommended model with an explanation and runner-up.
- **Model detail pages** — all metrics with raw benchmark components,
  provenance (source URL, retrieved date, verification status), pricing across
  all profiles, derived strengths/weaknesses, licensing and hardware.
- **Extras** — favorites, recently viewed, dark/light mode, keyboard
  navigation, loading skeletons, fully responsive.

Null values render as a gray "—" (never 0). Values flagged `placeholder: true`
in the dataset show an "Estimated" badge, meaning the number has not yet been
verified against its source.

## Stack

Next.js 14 (App Router) · TypeScript · TailwindCSS · shadcn/ui-style components
(Radix primitives) · Framer Motion · next-themes.

## Run

```bash
npm install
npm run dev    # http://localhost:3000
npm run build  # production build (deploys as-is on Vercel)
```

## Updating the data

Edit `agentic_models_research_v2.json` — it is the only data source. It is
imported exactly once (`lib/data.ts`); every card, table, calculator,
recommendation and model page derives from that import, so any change
propagates everywhere automatically:

- `npm run dev` — hot-reloads instantly on save
- production — re-run `npm run build` (values are baked in at build time)

Add or remove models, change scores, pricing, profiles or `last_updated`; the
superlative cards, rankings, filters, bounds and static model pages all
recompute. Set `placeholder: false` once a value is verified to clear its
Estimated badge. `null` means "no public data" and renders as a gray dash.
