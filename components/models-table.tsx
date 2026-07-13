"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Download,
  GitCompareArrows,
  Search,
  Star,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EstimatedBadge, NullDash } from "@/components/metric";
import { FavoriteButton } from "@/components/favorite-button";
import { FiltersPanel } from "@/components/filters-panel";
import { useFavorites } from "@/hooks/use-favorites";
import { useTaskProfile } from "@/hooks/use-task-profile";
import { models } from "@/lib/data";
import { downloadCsv, toCsv } from "@/lib/csv";
import { applyFilters, defaultFilters, type Filters } from "@/lib/filters";
import { fuzzyMatch } from "@/lib/fuzzy";
import {
  ARCHITECTURE_LABELS,
  HARDWARE_LABELS,
  TIER_LABELS,
  costPerSuccessfulTask,
} from "@/lib/metrics";
import { cn } from "@/lib/utils";
import type { Model, TaskProfile } from "@/types/model";

/* ------------------------------------------------------------------ */
/* Column definitions                                                  */
/* ------------------------------------------------------------------ */

type SortDir = "asc" | "desc";

interface Column {
  id: string;
  label: string;
  numeric?: boolean;
  defaultHidden?: boolean;
  sortValue: (m: Model, profile: TaskProfile) => number | string | null;
  csvValue: (m: Model, profile: TaskProfile) => string | number | boolean | null;
  render: (m: Model, profile: TaskProfile) => React.ReactNode;
}

function boolCell(v: boolean | null) {
  if (v == null) return <NullDash />;
  return v ? (
    <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-label="Yes" />
  ) : (
    <X className="h-4 w-4 text-red-500" aria-label="No" />
  );
}

const COLUMNS: Column[] = [
  {
    id: "model",
    label: "Model",
    sortValue: (m) => m.name.toLowerCase(),
    csvValue: (m) => m.name,
    render: (m) => (
      <div className="flex min-w-[160px] flex-col">
        <Link
          href={`/models/${m.id}`}
          className="font-medium hover:underline"
          onClick={(e) => e.stopPropagation()}
        >
          {m.name}
        </Link>
        <span className="text-xs text-muted-foreground">
          {TIER_LABELS[m.deployment_footprint.tier]}
        </span>
      </div>
    ),
  },
  {
    id: "developer",
    label: "Developer",
    sortValue: (m) => m.developer.toLowerCase(),
    csvValue: (m) => m.developer,
    render: (m) => <span className="whitespace-nowrap">{m.developer}</span>,
  },
  {
    id: "tool_calling",
    label: "Tool Calling",
    numeric: true,
    sortValue: (m) => m.tool_calling_accuracy?.value ?? null,
    csvValue: (m) => m.tool_calling_accuracy?.value ?? null,
    render: (m) =>
      m.tool_calling_accuracy?.value == null ? (
        <NullDash />
      ) : (
        <span className="inline-flex items-center gap-1.5 tabular-nums">
          {m.tool_calling_accuracy.value.toFixed(1)}%
          {m.tool_calling_accuracy.placeholder && <EstimatedBadge />}
        </span>
      ),
  },
  {
    id: "reliability",
    label: "Reliability",
    numeric: true,
    sortValue: (m) => m.reliability?.value ?? null,
    csvValue: (m) => m.reliability?.value ?? null,
    render: (m) =>
      m.reliability?.value == null ? (
        <NullDash />
      ) : (
        <span className="inline-flex items-center gap-1.5 tabular-nums">
          {m.reliability.value.toFixed(1)}%
          {m.reliability.placeholder && <EstimatedBadge />}
        </span>
      ),
  },
  {
    id: "speed",
    label: "Speed",
    numeric: true,
    sortValue: (m) => m.speed?.value ?? null,
    csvValue: (m) => m.speed?.value ?? null,
    render: (m) =>
      m.speed?.value == null ? (
        <NullDash />
      ) : (
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap tabular-nums">
          {Math.round(m.speed.value)} tok/s
          {m.speed.placeholder && <EstimatedBadge />}
        </span>
      ),
  },
  {
    id: "cost",
    label: "Cost / Task",
    numeric: true,
    sortValue: (m, p) => costPerSuccessfulTask(m, p),
    csvValue: (m, p) => {
      const c = costPerSuccessfulTask(m, p);
      return c == null ? null : Number(c.toFixed(4));
    },
    render: (m, p) => {
      const c = costPerSuccessfulTask(m, p);
      return c == null ? (
        <NullDash />
      ) : (
        <span className="inline-flex items-center gap-1.5 tabular-nums">
          <AnimatedCost value={c} />
          {(m.pricing.placeholder || m.reliability.placeholder) && <EstimatedBadge />}
        </span>
      );
    },
  },
  {
    id: "architecture",
    label: "Architecture",
    sortValue: (m) => m.deployment_footprint.architecture,
    csvValue: (m) => m.deployment_footprint.architecture,
    render: (m) => (
      <Badge variant="secondary" className="font-normal">
        {ARCHITECTURE_LABELS[m.deployment_footprint.architecture]}
      </Badge>
    ),
  },
  {
    id: "params_active",
    label: "Active Params",
    numeric: true,
    sortValue: (m) => m.deployment_footprint.params_active_b,
    csvValue: (m) => m.deployment_footprint.params_active_b,
    render: (m) =>
      m.deployment_footprint.params_active_b == null ? (
        <NullDash />
      ) : (
        <span className="tabular-nums">{m.deployment_footprint.params_active_b}B</span>
      ),
  },
  {
    id: "params_total",
    label: "Total Params",
    numeric: true,
    sortValue: (m) => m.deployment_footprint.params_total_b,
    csvValue: (m) => m.deployment_footprint.params_total_b,
    render: (m) =>
      m.deployment_footprint.params_total_b == null ? (
        <NullDash />
      ) : (
        <span className="tabular-nums">{m.deployment_footprint.params_total_b}B</span>
      ),
  },
  {
    id: "hardware",
    label: "Hardware",
    sortValue: (m) => m.deployment_footprint.min_hardware,
    csvValue: (m) => HARDWARE_LABELS[m.deployment_footprint.min_hardware],
    render: (m) => (
      <span className="whitespace-nowrap text-xs">
        {HARDWARE_LABELS[m.deployment_footprint.min_hardware]}
      </span>
    ),
  },
  {
    id: "license",
    label: "License",
    defaultHidden: true,
    sortValue: (m) => m.deployment_footprint.license.toLowerCase(),
    csvValue: (m) => m.deployment_footprint.license,
    render: (m) => (
      <span className="whitespace-nowrap text-xs">
        {m.deployment_footprint.license}
      </span>
    ),
  },
  {
    id: "open_weights",
    label: "Open Weights",
    defaultHidden: true,
    sortValue: (m) => (m.deployment_footprint.open_weights ? 1 : 0),
    csvValue: (m) => m.deployment_footprint.open_weights,
    render: (m) => boolCell(m.deployment_footprint.open_weights),
  },
  {
    id: "commercial",
    label: "Commercial Use",
    defaultHidden: true,
    sortValue: (m) =>
      m.deployment_footprint.commercial_use == null
        ? null
        : m.deployment_footprint.commercial_use
          ? 1
          : 0,
    csvValue: (m) => m.deployment_footprint.commercial_use,
    render: (m) => boolCell(m.deployment_footprint.commercial_use),
  },
];

/** Cost cell with a subtle animation when the task profile changes. */
function AnimatedCost({ value }: { value: number }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={value.toFixed(4)}
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 6 }}
        transition={{ duration: 0.18 }}
        className="inline-block"
      >
        ${value.toFixed(3)}
      </motion.span>
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ */
/* Table                                                               */
/* ------------------------------------------------------------------ */

const PAGE_SIZE = 10;

export function ModelsTable() {
  const router = useRouter();
  const { profile } = useTaskProfile();
  const { favorites, hydrated } = useFavorites();

  const [query, setQuery] = useState("");
  const [sortCol, setSortCol] = useState<string>("cost");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [page, setPage] = useState(0);
  const [filters, setFilters] = useState<Filters>(() => defaultFilters(profile));
  const [hidden, setHidden] = useState<Set<string>>(
    () => new Set(COLUMNS.filter((c) => c.defaultHidden).map((c) => c.id))
  );
  const [selected, setSelected] = useState<string[]>([]);
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const visibleColumns = useMemo(
    () => COLUMNS.filter((c) => !hidden.has(c.id)),
    [hidden]
  );

  const filtered = useMemo(() => {
    let list = applyFilters(models, filters, profile);
    if (favoritesOnly && hydrated) {
      list = list.filter((m) => favorites.includes(m.id));
    }
    if (query.trim()) {
      list = list
        .map((m) => ({
          m,
          score: fuzzyMatch(query, [
            m.name,
            m.developer,
            m.deployment_footprint.license,
          ]),
        }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .map((x) => x.m);
    }
    return list;
  }, [filters, profile, query, favoritesOnly, favorites, hydrated]);

  const sorted = useMemo(() => {
    if (query.trim() && sortCol === "") return filtered;
    const col = COLUMNS.find((c) => c.id === sortCol);
    if (!col) return filtered;
    const dir = sortDir === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const av = col.sortValue(a, profile);
      const bv = col.sortValue(b, profile);
      if (av == null && bv == null) return 0;
      if (av == null) return 1; // nulls last
      if (bv == null) return -1;
      if (typeof av === "string" && typeof bv === "string")
        return av.localeCompare(bv) * dir;
      return ((av as number) - (bv as number)) * dir;
    });
  }, [filtered, sortCol, sortDir, profile, query]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const pageRows = useMemo(
    () => sorted.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE),
    [sorted, safePage]
  );

  useEffect(() => setPage(0), [query, filters, favoritesOnly]);

  const toggleSort = useCallback(
    (id: string) => {
      if (sortCol === id) {
        setSortDir((d) => (d === "asc" ? "desc" : "asc"));
      } else {
        setSortCol(id);
        const col = COLUMNS.find((c) => c.id === id);
        setSortDir(col?.numeric ? "desc" : "asc");
        if (id === "cost") setSortDir("asc");
      }
    },
    [sortCol]
  );

  const exportCsv = useCallback(() => {
    const headers = visibleColumns.map((c) => c.label);
    const rows = sorted.map((m) => visibleColumns.map((c) => c.csvValue(m, profile)));
    downloadCsv(
      `agentic-models-${profile.id}.csv`,
      toCsv(headers, rows)
    );
  }, [visibleColumns, sorted, profile]);

  const toggleSelect = useCallback((id: string) => {
    setSelected((prev) =>
      prev.includes(id)
        ? prev.filter((s) => s !== id)
        : prev.length >= 5
          ? prev
          : [...prev, id]
    );
  }, []);

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search model, developer, license…"
            className="pl-8"
            aria-label="Fuzzy search models"
          />
        </div>
        <FiltersPanel filters={filters} onChange={setFilters} />
        <Button
          variant={favoritesOnly ? "secondary" : "outline"}
          size="sm"
          className="gap-1.5"
          onClick={() => setFavoritesOnly((v) => !v)}
          aria-pressed={favoritesOnly}
        >
          <Star
            className={cn("h-3.5 w-3.5", favoritesOnly && "fill-amber-400 text-amber-400")}
          />
          Favorites
        </Button>
        <div className="ml-auto flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5">
                <Columns3 className="h-3.5 w-3.5" /> Columns
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel>Toggle columns</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {COLUMNS.map((c) => (
                <DropdownMenuCheckboxItem
                  key={c.id}
                  checked={!hidden.has(c.id)}
                  disabled={c.id === "model"}
                  onCheckedChange={(checked) =>
                    setHidden((prev) => {
                      const next = new Set(prev);
                      if (checked) next.delete(c.id);
                      else next.add(c.id);
                      return next;
                    })
                  }
                >
                  {c.label}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant="outline" size="sm" className="gap-1.5" onClick={exportCsv}>
            <Download className="h-3.5 w-3.5" /> CSV
          </Button>
        </div>
      </div>

      {/* Compare bar */}
      <AnimatePresence>
        {selected.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2">
              <span className="text-sm text-muted-foreground">
                {selected.length} selected (max 5)
              </span>
              {selected.map((id) => {
                const m = models.find((x) => x.id === id);
                return (
                  <Badge key={id} variant="secondary" className="gap-1">
                    {m?.name}
                    <button
                      aria-label={`Remove ${m?.name}`}
                      onClick={() => toggleSelect(id)}
                      className="ml-0.5 rounded-full hover:text-destructive"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                );
              })}
              <div className="ml-auto flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => setSelected([])}>
                  Clear
                </Button>
                <Button
                  size="sm"
                  className="gap-1.5"
                  disabled={selected.length < 2}
                  onClick={() => router.push(`/compare?models=${selected.join(",")}`)}
                >
                  <GitCompareArrows className="h-3.5 w-3.5" />
                  Compare
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Table */}
      <div className="max-h-[70vh] overflow-auto rounded-lg border">
        <Table>
          <TableHeader className="sticky top-0 z-10 bg-background shadow-[0_1px_0_0_hsl(var(--border))]">
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-10">
                <span className="sr-only">Compare</span>
              </TableHead>
              <TableHead className="w-8">
                <span className="sr-only">Favorite</span>
              </TableHead>
              {visibleColumns.map((c) => (
                <TableHead key={c.id} className={cn(c.numeric && "text-right")}>
                  <button
                    className={cn(
                      "inline-flex items-center gap-1 rounded px-1 py-0.5 -mx-1 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      sortCol === c.id && "text-foreground"
                    )}
                    onClick={() => toggleSort(c.id)}
                    aria-label={`Sort by ${c.label}`}
                  >
                    {c.label}
                    {sortCol === c.id ? (
                      sortDir === "asc" ? (
                        <ArrowUp className="h-3 w-3" />
                      ) : (
                        <ArrowDown className="h-3 w-3" />
                      )
                    ) : (
                      <ArrowUpDown className="h-3 w-3 opacity-40" />
                    )}
                  </button>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageRows.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={visibleColumns.length + 2}
                  className="h-24 text-center text-muted-foreground"
                >
                  No models match the current search and filters.
                </TableCell>
              </TableRow>
            )}
            {pageRows.map((m) => (
              <TableRow
                key={m.id}
                className="cursor-pointer"
                onClick={() => router.push(`/models/${m.id}`)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") router.push(`/models/${m.id}`);
                }}
                tabIndex={0}
              >
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <Checkbox
                    checked={selected.includes(m.id)}
                    disabled={!selected.includes(m.id) && selected.length >= 5}
                    onCheckedChange={() => toggleSelect(m.id)}
                    aria-label={`Select ${m.name} for comparison`}
                  />
                </TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <FavoriteButton id={m.id} />
                </TableCell>
                {visibleColumns.map((c) => (
                  <TableCell key={c.id} className={cn(c.numeric && "text-right")}>
                    {c.render(m, profile)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {sorted.length} of {models.length} models
        </span>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={safePage === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            aria-label="Previous page"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="tabular-nums">
            Page {safePage + 1} / {pageCount}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={safePage >= pageCount - 1}
            onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
            aria-label="Next page"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
