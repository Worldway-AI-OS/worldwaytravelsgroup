import { createFileRoute } from "@tanstack/react-router";
import { PageShell, PageHero } from "@/components/search-shell";

export const Route = createFileRoute("/flights/pre-purchased")({
  head: () => ({
    meta: [
      { title: "Pre-Purchased Flights — Worldway Travels Group" },
      { name: "description", content: "Exclusive pre-purchased premium and business cabin allotments at curated fares." },
    ],
  }),
  component: PrePurchasedPage,
});

function PrePurchasedPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow="Pre-Purchased Flights"
        title="Secured cabins, extraordinary value."
        subtitle="Our concierge team has pre-purchased seats across premium and business class on select routes."
        image="https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=2000&q=80"
      />
      <section className="mx-auto max-w-5xl px-6 py-16">
        <div className="rounded-2xl border border-border/60 bg-card/40 p-10 text-center">
          <div className="text-xs uppercase tracking-[0.3em] text-primary">Coming Soon</div>
          <h2 className="mt-4 font-serif text-3xl text-foreground">Pre-purchased inventory is being curated.</h2>
          <p className="mt-4 text-muted-foreground">
            Contact our concierge to access current pre-purchased premium cabin allotments.
          </p>
        </div>
      </section>
    </PageShell>
  );
}