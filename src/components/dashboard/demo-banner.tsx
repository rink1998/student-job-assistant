import { Info } from "lucide-react";

export function DemoBanner() {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-accent/15 bg-accent-soft/70 px-3.5 py-2.5 text-sm text-navy-muted sm:items-center">
      <Info className="mt-0.5 size-4 shrink-0 text-accent sm:mt-0" aria-hidden />
      <p>
        <span className="font-medium text-navy">Demo data only.</span> Listings,
        employers, match scores, and applications are sample content for product
        exploration—not live vacancies.
      </p>
    </div>
  );
}
