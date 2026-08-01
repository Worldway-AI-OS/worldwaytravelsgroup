import { createFileRoute } from "@tanstack/react-router";
import { PageShell, PageHero } from "@/components/search-shell";
import { ActivityExplorer } from "@/components/activities/activity-explorer";

export const Route = createFileRoute("/activities/")({
  head: () => ({
    meta: [
      { title: "Activities & Experiences — Worldway Travels Group" },
      {
        name: "description",
        content:
          "Browse the full Viator catalogue of tours, tastings and access-only experiences worldwide, bookable through Worldway.",
      },
      { property: "og:title", content: "Activities & Experiences — Worldway Travels Group" },
      {
        property: "og:description",
        content: "Live Viator experiences worldwide, curated by Worldway Travels Group.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ActivitiesPage,
});

function ActivitiesPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow="Activities"
        title="Access, arranged in advance."
        subtitle="Private after-hours museums, chef tables, heli-skiing, and beyond."
        image="https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=2000&q=80"
      />
      <ActivityExplorer />
    </PageShell>
  );
}
