"use client";

import { SlidersHorizontal, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ALL_DEVELOPERS,
  ALL_LICENSES,
  RELIABILITY_BOUNDS,
  SPEED_BOUNDS,
  costBounds,
  countActiveFilters,
  defaultFilters,
  type Filters,
  type TriState,
} from "@/lib/filters";
import { HARDWARE_LABELS, TIER_LABELS, ARCHITECTURE_LABELS } from "@/lib/metrics";
import { useTaskProfile } from "@/hooks/use-task-profile";

function CheckGroup({
  title,
  options,
  selected,
  onChange,
}: {
  title: string;
  options: Array<{ value: string; label: string }>;
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </legend>
      <div className="space-y-1.5">
        {options.map((o) => {
          const id = `${title}-${o.value}`;
          return (
            <div key={o.value} className="flex items-center gap-2">
              <Checkbox
                id={id}
                checked={selected.includes(o.value)}
                onCheckedChange={(c) =>
                  onChange(
                    c === true
                      ? [...selected, o.value]
                      : selected.filter((s) => s !== o.value)
                  )
                }
              />
              <Label htmlFor={id} className="cursor-pointer font-normal">
                {o.label}
              </Label>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}

function TriStateSelect({
  title,
  value,
  onChange,
}: {
  title: string;
  value: TriState;
  onChange: (v: TriState) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </Label>
      <Select value={value} onValueChange={(v) => onChange(v as TriState)}>
        <SelectTrigger className="h-8">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="any">Any</SelectItem>
          <SelectItem value="yes">Yes</SelectItem>
          <SelectItem value="no">No</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}

function RangeFilter({
  title,
  bounds,
  value,
  step,
  format,
  onChange,
}: {
  title: string;
  bounds: [number, number];
  value: [number, number];
  step: number;
  format: (v: number) => string;
  onChange: (v: [number, number]) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {title}
        </Label>
        <span className="text-xs tabular-nums text-muted-foreground">
          {format(value[0])} – {format(value[1])}
        </span>
      </div>
      <Slider
        min={bounds[0]}
        max={bounds[1]}
        step={step}
        value={value}
        onValueChange={(v) => onChange(v as [number, number])}
        aria-label={title}
      />
    </div>
  );
}

export function FiltersPanel({
  filters,
  onChange,
}: {
  filters: Filters;
  onChange: (f: Filters) => void;
}) {
  const { profile } = useTaskProfile();
  const active = countActiveFilters(filters, profile);
  const cb = costBounds(profile);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Filters
          {active > 0 && (
            <span className="rounded-full bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground">
              {active}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="max-h-[70vh] w-80 overflow-y-auto">
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">Filters</p>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 gap-1.5 px-2 text-xs"
              onClick={() => onChange(defaultFilters(profile))}
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </Button>
          </div>

          <CheckGroup
            title="Developer"
            options={ALL_DEVELOPERS.map((d) => ({ value: d, label: d }))}
            selected={filters.developers}
            onChange={(developers) => onChange({ ...filters, developers })}
          />
          <CheckGroup
            title="Architecture"
            options={Object.entries(ARCHITECTURE_LABELS).map(([value, label]) => ({
              value,
              label,
            }))}
            selected={filters.architectures}
            onChange={(architectures) => onChange({ ...filters, architectures })}
          />
          <CheckGroup
            title="Tier"
            options={Object.entries(TIER_LABELS).map(([value, label]) => ({
              value,
              label,
            }))}
            selected={filters.tiers}
            onChange={(tiers) => onChange({ ...filters, tiers })}
          />
          <CheckGroup
            title="Hardware"
            options={Object.entries(HARDWARE_LABELS).map(([value, label]) => ({
              value,
              label,
            }))}
            selected={filters.hardware}
            onChange={(hardware) => onChange({ ...filters, hardware })}
          />
          <CheckGroup
            title="License"
            options={ALL_LICENSES.map((l) => ({ value: l, label: l }))}
            selected={filters.licenses}
            onChange={(licenses) => onChange({ ...filters, licenses })}
          />

          <div className="grid grid-cols-2 gap-3">
            <TriStateSelect
              title="Open weights"
              value={filters.openWeights}
              onChange={(openWeights) => onChange({ ...filters, openWeights })}
            />
            <TriStateSelect
              title="Commercial use"
              value={filters.commercialUse}
              onChange={(commercialUse) => onChange({ ...filters, commercialUse })}
            />
          </div>

          <RangeFilter
            title="Speed (tok/s)"
            bounds={SPEED_BOUNDS}
            value={filters.speedRange}
            step={1}
            format={(v) => `${Math.round(v)}`}
            onChange={(speedRange) => onChange({ ...filters, speedRange })}
          />
          <RangeFilter
            title="Reliability (%)"
            bounds={RELIABILITY_BOUNDS}
            value={filters.reliabilityRange}
            step={0.5}
            format={(v) => `${v.toFixed(1)}`}
            onChange={(reliabilityRange) => onChange({ ...filters, reliabilityRange })}
          />
          <RangeFilter
            title="Cost / successful task ($)"
            bounds={cb}
            value={filters.costRange}
            step={0.01}
            format={(v) => `$${v.toFixed(2)}`}
            onChange={(costRange) => onChange({ ...filters, costRange })}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}
