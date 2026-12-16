import { Hero } from "@/components/landing/hero";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <section
          id="product"
          className="border-t border-border bg-surface"
          aria-labelledby="product-heading"
        >
          <div className="container-page py-[var(--section-y)]">
            <h2
              id="product-heading"
              className="font-display text-2xl font-semibold tracking-[-0.03em] text-navy sm:text-3xl"
            >
              Built for student visas and Australian hiring.
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-navy-muted sm:text-lg">
              Student Job Assistant helps you find roles that fit your study
              schedule, visa conditions, and career goals—then guides every
              application with focused AI support.
            </p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
