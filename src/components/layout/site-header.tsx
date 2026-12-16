import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function SiteHeader() {
  return (
    <header className="absolute inset-x-0 top-0 z-20 animate-fade-in">
      <div className="container-page flex h-16 items-center justify-between sm:h-20">
        <Link
          href="/"
          className="font-display text-[0.95rem] font-semibold tracking-[-0.02em] text-navy transition-opacity hover:opacity-80"
        >
          Student Job Assistant
        </Link>

        <nav className="flex items-center gap-2 sm:gap-3" aria-label="Primary">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-sm font-medium text-white shadow-[0_1px_0_rgb(255_255_255_/_20%)_inset] transition-[background-color,transform] hover:bg-accent-hover active:scale-[0.98]"
          >
            Open dashboard
            <ArrowUpRight className="size-3.5 opacity-90" aria-hidden />
          </Link>
        </nav>
      </div>
    </header>
  );
}
