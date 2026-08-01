import { createFileRoute } from "@tanstack/react-router";
import { PageShell, PageHero } from "@/components/search-shell";
import { ToursCatalogue } from "@/components/tours-catalogue";

const url = "https://worldwaytravelsgroup.com/tours";
const description =
  "Browse 1,174+ multi-day guided tours worldwide with full day-by-day itineraries, live pricing, live availability and instant booking.";

export const Route = createFileRoute("/tours/")({
  head: () => ({
    meta: [
      { title: "Tours — Guided Journeys Worldwide | Worldway Travels Group" },
      { name: "description", content: description },
      { property: "og:title", content: "Tours — Guided Journeys Worldwide" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: url },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: url }],
  }),
  component: Page,
});

function Page() {
  return (
    <PageShell>
      <PageHero
        eyebrow="Tours"
        title="Multi-day journeys, expertly led."
        subtitle="1,174+ small-group and independent tours with day-by-day itineraries, live departures and live pricing."
        image="https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=2000&q=80"
      />
      <ToursCatalogue />
    </PageShell>
  );
}
