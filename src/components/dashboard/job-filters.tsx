"use client";

import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DEFAULT_FILTERS } from "@/lib/jobs";
import type {
  EmploymentType,
  ExperienceLevel,
  JobCategory,
  JobFilters,
  JobLocation,
} from "@/types";

const LOCATIONS: Array<JobLocation | "All"> = [
  "All",
  "Sydney",
  "Melbourne",
  "Brisbane",
  "Perth",
  "Adelaide",
];

const CATEGORIES: Array<JobCategory | "All"> = [
  "All",
  "Retail",
  "Warehouse",
  "Hospitality",
  "Customer Service",
  "Administration",
];

const EMPLOYMENT_TYPES: Array<EmploymentType | "All"> = [
  "All",
  "Casual",
  "Part-time",
];

const EXPERIENCE_LEVELS: Array<ExperienceLevel | "All"> = [
  "All",
  "No experience",
  "Entry level",
  "Some experience",
];

const PAY_OPTIONS: Array<{ label: string; value: number | null }> = [
  { label: "Any pay", value: null },
  { label: "$25+/hr", value: 25 },
  { label: "$28+/hr", value: 28 },
  { label: "$30+/hr", value: 30 },
  { label: "$32+/hr", value: 32 },
];

const selectClassName =
  "h-10 w-full rounded-xl border border-border bg-white px-3 text-sm text-navy outline-none transition-[border-color,box-shadow] focus:border-accent/40 focus:ring-2 focus:ring-[var(--ring)]";

type JobFiltersProps = {
  filters: JobFilters;
  onChange: (next: JobFilters) => void;
  resultCount: number;
};

export function JobFiltersPanel({
  filters,
  onChange,
  resultCount,
}: JobFiltersProps) {
  const update = <K extends keyof JobFilters>(key: K, value: JobFilters[K]) => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <section className="rounded-2xl border border-border bg-white p-4 shadow-[0_1px_2px_rgb(11_31_58_/_4%)] sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-base font-semibold tracking-[-0.02em] text-navy">
            Filters
          </h2>
          <p className="text-sm text-navy-muted">
            {resultCount} demo listing{resultCount === 1 ? "" : "s"} match your
            criteria
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onChange({ ...DEFAULT_FILTERS })}
        >
          <RotateCcw className="size-3.5" aria-hidden />
          Reset
        </Button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <label className="block space-y-1.5">
          <span className="text-xs font-medium uppercase tracking-[0.08em] text-navy-soft">
            Location
          </span>
          <select
            className={selectClassName}
            value={filters.location}
            onChange={(event) =>
              update("location", event.target.value as JobFilters["location"])
            }
          >
            {LOCATIONS.map((location) => (
              <option key={location} value={location}>
                {location === "All" ? "All locations" : location}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium uppercase tracking-[0.08em] text-navy-soft">
            Job category
          </span>
          <select
            className={selectClassName}
            value={filters.category}
            onChange={(event) =>
              update("category", event.target.value as JobFilters["category"])
            }
          >
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category === "All" ? "All categories" : category}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium uppercase tracking-[0.08em] text-navy-soft">
            Casual / Part-time
          </span>
          <select
            className={selectClassName}
            value={filters.employmentType}
            onChange={(event) =>
              update(
                "employmentType",
                event.target.value as JobFilters["employmentType"],
              )
            }
          >
            {EMPLOYMENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type === "All" ? "All types" : type}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium uppercase tracking-[0.08em] text-navy-soft">
            Hourly pay
          </span>
          <select
            className={selectClassName}
            value={filters.minPay === null ? "" : String(filters.minPay)}
            onChange={(event) => {
              const raw = event.target.value;
              update("minPay", raw === "" ? null : Number(raw));
            }}
          >
            {PAY_OPTIONS.map((option) => (
              <option
                key={option.label}
                value={option.value === null ? "" : option.value}
              >
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium uppercase tracking-[0.08em] text-navy-soft">
            Experience level
          </span>
          <select
            className={selectClassName}
            value={filters.experienceLevel}
            onChange={(event) =>
              update(
                "experienceLevel",
                event.target.value as JobFilters["experienceLevel"],
              )
            }
          >
            {EXPERIENCE_LEVELS.map((level) => (
              <option key={level} value={level}>
                {level === "All" ? "Any experience" : level}
              </option>
            ))}
          </select>
        </label>
      </div>
    </section>
  );
}
