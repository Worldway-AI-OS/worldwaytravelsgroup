import { createFileRoute } from "@tanstack/react-router";
import { PageShell, PageHero } from "@/components/search-shell";

export const Route = createFileRoute("/flights/fd")({
  head: () => ({
    meta: [
      { title: "FD Flights — Worldway Travels Group" },
      { name: "description", content: "Fixed-departure (FD) flights — guaranteed group departures on premier routes." },
    ],
  }),
  component: FdFlightsPage,
});

function FdFlightsPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow="FD Flights"
        title="Fixed departures, guaranteed seats."
        subtitle="Confirmed group departures on curated international routes — priced and ticketed in advance."
        image="https://images.unsplash.com/photo-1540962351504-03099e0a754b?auto=format&fit=crop&w=2000&q=80"
      />
      <section className="mx-auto max-w-5xl px-6 py-16">
        <div className="rounded-2xl border border-border/60 bg-card/40 p-10 text-center">
          <div className="text-xs uppercase tracking-[0.3em] text-primary">Coming Soon</div>
          <h2 className="mt-4 font-serif text-3xl text-foreground">FD flight schedules are being finalised.</h2>
          <p className="mt-4 text-muted-foreground">
            Contact our concierge to reserve seats on upcoming fixed-departure flights.
          </p>
        </div>
      </section>
    </PageShell>
  );
}