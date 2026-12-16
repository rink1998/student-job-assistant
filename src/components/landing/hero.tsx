import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

export function Hero() {
  return (
    <section className="relative flex min-h-dvh flex-col justify-center overflow-hidden bg-atmosphere pt-20">
      <div
        className="pointer-events-none absolute inset-0 bg-grid opacity-70"
        aria-hidden
      />

      <div className="container-page relative z-10 grid items-center gap-14 pb-20 pt-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-16 lg:pb-28 lg:pt-12">
        <div className="max-w-xl">
          <p className="animate-fade-up font-display text-sm font-semibold tracking-[-0.01em] text-accent [animation-delay:40ms]">
            Student Job Assistant
          </p>

          <h1 className="animate-fade-up mt-5 font-display text-[2.35rem] font-semibold leading-[1.08] tracking-[-0.045em] text-navy text-balance sm:text-5xl lg:text-[3.35rem] [animation-delay:120ms]">
            Land work-ready roles in Australia—without the noise.
          </h1>

          <p className="animate-fade-up mt-6 max-w-md text-base leading-relaxed text-navy-muted sm:text-lg [animation-delay:220ms]">
            Premium AI guidance for international students: discover visa-friendly
            jobs, tailor applications, and move from search to offer with clarity.
          </p>

          <div
            id="get-started"
            className="animate-fade-up mt-9 flex flex-col gap-3 sm:flex-row sm:items-center [animation-delay:320ms]"
          >
            <Link
              href="/dashboard"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-accent px-6 text-[0.95rem] font-medium text-white transition-[background-color,transform,box-shadow] hover:bg-accent-hover hover:shadow-[0_10px_30px_-12px_rgb(0_102_255_/_55%)] active:scale-[0.98]"
            >
              Start your search
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link
              href="#product"
              className="inline-flex h-12 items-center justify-center rounded-xl px-5 text-[0.95rem] font-medium text-navy-muted transition-colors hover:text-navy"
            >
              See how it works
            </Link>
          </div>
        </div>

        <div
          className="animate-fade-up relative mx-auto w-full max-w-md lg:max-w-none [animation-delay:280ms]"
          aria-hidden
        >
          <div className="animate-float relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-border bg-white shadow-[var(--shadow-soft)]">
            <div className="absolute inset-0 bg-[linear-gradient(160deg,#f7f9fc_0%,#ffffff_45%,#e8f1ff_100%)]" />
            <div className="absolute inset-x-0 top-0 h-11 border-b border-border/80 bg-white/80 backdrop-blur-sm">
              <div className="flex h-full items-center gap-2 px-4">
                <span className="size-2 rounded-full bg-[#ff5f57]" />
                <span className="size-2 rounded-full bg-[#febc2e]" />
                <span className="size-2 rounded-full bg-[#28c840]" />
                <span className="ml-3 text-xs font-medium tracking-wide text-navy-soft">
                  Match preview
                </span>
              </div>
            </div>

            <div className="absolute inset-x-6 top-[4.25rem] space-y-3 sm:inset-x-8">
              <div className="flex items-center gap-2 text-accent">
                <Sparkles className="size-4" />
                <span className="text-xs font-semibold uppercase tracking-[0.14em]">
                  AI ranked
                </span>
              </div>
              <div className="space-y-2.5">
                <div className="h-3 w-[78%] rounded-full bg-navy/10" />
                <div className="h-3 w-[58%] rounded-full bg-navy/8" />
              </div>
              <div className="mt-6 grid gap-2.5">
                {[
                  { w: "92%", label: "Visa-friendly retail" },
                  { w: "86%", label: "Campus hospitality" },
                  { w: "81%", label: "Admin support" },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center gap-3 rounded-xl border border-border/90 bg-white/90 px-3.5 py-3"
                  >
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-accent-soft">
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{ width: row.w }}
                      />
                    </div>
                    <span className="shrink-0 text-xs font-medium text-navy-muted">
                      {row.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
