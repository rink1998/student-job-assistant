"use client";

import { MapPin, Search } from "lucide-react";
import type { JobFilters, JobLocation } from "@/types";

const LOCATIONS: JobLocation[] = [
  "Sydney",
  "Melbourne",
  "Brisbane",
  "Perth",
  "Adelaide",
];

type WelcomeHeaderProps = {
  filters: JobFilters;
  onChange: (next: JobFilters) => void;
};

export function WelcomeHeader({ filters, onChange }: WelcomeHeaderProps) {
  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_1px_2px_rgb(11_31_58_/_4%),0_12px_32px_rgb(11_31_58_/_5%)]">
      <div className="relative px-5 py-6 sm:px-7 sm:py-8">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_80%_at_100%_0%,rgb(0_102_255_/_8%),transparent_55%)]"
          aria-hidden
        />
        <div className="relative">
          <p className="text-sm font-medium text-accent">
            Good morning, welcome back!
          </p>
          <h1 className="mt-2 max-w-2xl font-display text-2xl font-semibold tracking-[-0.035em] text-navy sm:text-[1.85rem]">
            Your Sydney job search, organised in one place.
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-navy-muted sm:text-[0.95rem]">
            Explore visa-friendly casual and part-time demo roles, track
            applications, and save opportunities that fit your study week.
          </p>

          <div className="mt-6 flex flex-col gap-3 lg:flex-row">
            <label className="relative block flex-1">
              <span className="sr-only">Search jobs</span>
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-navy-soft"
                aria-hidden
              />
              <input
                type="search"
                value={filters.query}
                onChange={(event) =>
                  onChange({ ...filters, query: event.target.value })
                }
                placeholder="Search roles, skills, or companies"
                className="h-12 w-full rounded-xl border border-border bg-surface/60 pr-4 pl-10 text-sm text-navy outline-none transition-[border-color,box-shadow,background-color] placeholder:text-navy-soft focus:border-accent/40 focus:bg-white focus:ring-2 focus:ring-[var(--ring)]"
              />
            </label>

            <label className="relative block w-full lg:w-56">
              <span className="sr-only">Location</span>
              <MapPin
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-navy-soft"
                aria-hidden
              />
              <select
                value={filters.location === "All" ? "Sydney" : filters.location}
                onChange={(event) =>
                  onChange({
                    ...filters,
                    location: event.target.value as JobLocation,
                  })
                }
                className="h-12 w-full appearance-none rounded-xl border border-border bg-surface/60 pr-4 pl-10 text-sm text-navy outline-none transition-[border-color,box-shadow,background-color] focus:border-accent/40 focus:bg-white focus:ring-2 focus:ring-[var(--ring)]"
              >
                {LOCATIONS.map((location) => (
                  <option key={location} value={location}>
                    {location}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>
    </section>
  );
}
