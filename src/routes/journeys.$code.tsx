import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { JourneyGrid, DemoNotice } from "@/components/partners/journey-ui";
import { getJourney, formatJourneyPrice, relatedJourneys, type Journey } from "@/lib/journeys";
import { QuoteRequestDialog } from "@/components/catalogue/quote-request-dialog";
import type { CatalogueProduct } from "@/lib/catalogue-types";
import { Check, MapPin, Users, CalendarDays, Star } from "lucide-react";

export const Route = createFileRoute("/journeys/$code")({
  loader: ({ params }) => {
    const journey = getJourney(params.code);
    if (!journey) throw notFound();
    return { journey, related: relatedJourneys(journey) };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return {
        meta: [
          { title: "Journey unavailable — Worldway Travels Group" },
          { name: "robots", content: "noindex" },
        ],
      };
    }
    const j = loaderData.journey;
    const title = `${j.title} — ${j.partnerName} | Worldway Travels Group`;
    const description = `${j.durationDays}-day ${j.collection.toLowerCase()} in ${j.country} with ${j.partnerName}. From ${j.currency} ${j.priceFrom.toLocaleString()} per person.`;
    const url = `https://worldwaytravelsgroup.com/journeys/${j.code}`;
    return {
      meta: [
        { title },
        { name: "description", content: description.slice(0, 158) },
        { property: "og:title", content: title },
        { property: "og:description", content: description.slice(0, 158) },
        { property: "og:type", content: "website" },
        { property: "og:url", content: url },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "TouristTrip",
            name: j.title,
            description: j.subtitle,
            touristType: j.groupStyle,
            provider: { "@type": "Organization", name: j.partnerName },
            offers: { "@type": "Offer", price: j.priceFrom, priceCurrency: j.currency },
            aggregateRating: j.reviewCount
              ? { "@type": "AggregateRating", ratingValue: j.rating, reviewCount: j.reviewCount }
              : undefined,
          }),
        },
      ],
    };
  },
  notFoundComponent: JourneyNotFound,
  errorComponent: JourneyNotFound,
  component: JourneyDetail,
});

function JourneyNotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center">
      <h1 className="font-serif text-3xl">Journey unavailable</h1>
      <p className="mt-3 text-muted-foreground">
        This itinerary is no longer published. Browse the full collection instead.
      </p>
      <Button asChild className="mt-6">
        <Link to="/journeys">All journeys</Link>
      </Button>
    </div>
  );
}

function JourneyDetail() {
  const { journey: j, related } = Route.useLoaderData() as { journey: Journey; related: Journey[] };

  const asProduct: CatalogueProduct = {
    slug: j.code.toLowerCase(),
    subtitle: j.subtitle,
    highlights: j.highlights,
    title: j.title,
    location: `${j.cities[0] ?? j.country}, ${j.country}`,
    description: j.subtitle,
    image: j.media.hero,
    priceFrom: j.priceFrom,
    currency: j.currency,
    duration: `${j.durationDays} days`,
    tags: j.interests,
    region: j.region,
    kind: j.collectionKind as CatalogueProduct["kind"],
    collectionTitle: j.collection,
    detailBase: "/journeys",
    supplier: j.partnerName,
    supplierStatus: "on-request",
    rating: j.rating,
    reviewCount: j.reviewCount,
    luxuryLevel: j.luxuryLevel,
    travelStyles: [j.groupStyle],
    interests: j.interests,
    durationNights: j.durationNights,
    familyFriendly: j.interests.includes("family"),
    accessible: false,
    groupSize: j.groupStyle === "private" || j.groupStyle === "charter" ? "private" : "small-group",
    departureMonths: j.departures.map((d) => d.date.slice(0, 7)),
    country: j.country,
  } as CatalogueProduct;

  return (
    <article className="pb-20">
      <header className="relative h-[52vh] min-h-[380px] w-full overflow-hidden">
        <img
          src={j.media.hero}
          alt={`${j.title} in ${j.country}`}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 mx-auto max-w-6xl px-4 pb-8">
          <div className="flex flex-wrap gap-2">
            <Badge className="bg-background/90 text-foreground">{j.partnerName}</Badge>
            <Badge variant="secondary">{j.collection}</Badge>
            {j.dataSource === "demonstration" ? (
              <Badge variant="outline">Sample itinerary</Badge>
            ) : null}
          </div>
          <h1 className="mt-3 font-serif text-4xl md:text-5xl">{j.title}</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">{j.subtitle}</p>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-10 px-4 pt-10 lg:grid-cols-[1fr_320px]">
        <div className="space-y-10">
          <DemoNotice />

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              {
                icon: <CalendarDays className="h-4 w-4" />,
                label: "Duration",
                value: `${j.durationDays} days`,
              },
              {
                icon: <MapPin className="h-4 w-4" />,
                label: "Route",
                value: j.cities.slice(0, 3).join(" · ") || j.country,
              },
              {
                icon: <Users className="h-4 w-4" />,
                label: "Group",
                value: `${j.groupStyle}, max ${j.groupSizeMax}`,
              },
              {
                icon: <Star className="h-4 w-4" />,
                label: "Rating",
                value: `${j.rating} (${j.reviewCount})`,
              },
            ].map((s) => (
              <div key={s.label} className="rounded-lg border border-border/60 p-3">
                <p className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-muted-foreground">
                  {s.icon}
                  {s.label}
                </p>
                <p className="mt-1 text-sm">{s.value}</p>
              </div>
            ))}
          </div>

          <section>
            <h2 className="font-serif text-2xl">Journey highlights</h2>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {j.highlights.map((h) => (
                <li key={h} className="flex gap-2 text-sm text-muted-foreground">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  {h}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="font-serif text-2xl">Day by day</h2>
            <Accordion type="single" collapsible className="mt-4">
              {j.itinerary.map((day) => (
                <AccordionItem key={day.day} value={`d${day.day}`}>
                  <AccordionTrigger className="text-left">
                    <span className="text-sm">
                      <span className="text-muted-foreground">Day {day.day} — </span>
                      {day.title}
                    </span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <p className="text-sm text-muted-foreground">{day.description}</p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {day.location}
                      {day.accommodation ? ` · ${day.accommodation}` : ""}
                      {day.meals.length ? ` · Meals: ${day.meals.join(", ")}` : ""}
                    </p>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>

          <section className="grid gap-8 sm:grid-cols-2">
            <div>
              <h2 className="font-serif text-xl">What's included</h2>
              <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
                {j.inclusions.map((i) => (
                  <li key={i}>· {i}</li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="font-serif text-xl">Not included</h2>
              <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
                {j.exclusions.map((i) => (
                  <li key={i}>· {i}</li>
                ))}
              </ul>
            </div>
          </section>

          {j.extensions.length > 0 && (
            <section>
              <h2 className="font-serif text-xl">Extensions</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {j.extensions.map((e) => (
                  <Card key={e.title}>
                    <CardContent className="p-4">
                      <p className="text-sm font-medium">{e.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {e.nights} nights · from {j.currency} {e.priceFrom.toLocaleString()}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {j.reviews.length > 0 && (
            <section>
              <h2 className="font-serif text-xl">Guest reviews</h2>
              <div className="mt-3 space-y-3">
                {j.reviews.map((r) => (
                  <Card key={`${r.author}-${r.date}`}>
                    <CardContent className="p-4">
                      <p className="text-sm font-medium">
                        {r.title} — {r.rating}/5
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">{r.body}</p>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {r.author} · {r.date}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="font-serif text-xl">Booking terms</h2>
            <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
              {j.terms.map((t) => (
                <li key={t}>· {t}</li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Card>
            <CardContent className="space-y-4 p-5">
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground">From</p>
                <p className="font-serif text-3xl">{formatJourneyPrice(j)}</p>
                <p className="text-xs text-muted-foreground">per person, twin share</p>
              </div>
              <div className="space-y-2">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">Departures</p>
                {j.departures.map((d) => (
                  <div key={d.date} className="flex items-center justify-between text-sm">
                    <span>{d.date}</span>
                    <span className="text-muted-foreground">
                      {d.availability}
                      {d.seatsRemaining != null ? ` · ${d.seatsRemaining} left` : ""}
                    </span>
                  </div>
                ))}
              </div>
              <QuoteRequestDialog
                product={asProduct}
                trigger={<Button className="w-full">Request a quotation</Button>}
              />
              <Button asChild variant="outline" className="w-full">
                <Link
                  to="/concierge"
                  search={{
                    prompt: `I'm interested in ${j.title} with ${j.partnerName} (${j.code}).`,
                  }}
                >
                  Ask the AI Concierge
                </Link>
              </Button>
              <p className="text-xs text-muted-foreground">
                Operated with {j.partnerName}. Availability and final pricing confirmed by your
                specialist within 24 hours.
              </p>
            </CardContent>
          </Card>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-16">
          <h2 className="font-serif text-2xl">You may also consider</h2>
          <div className="mt-6">
            <JourneyGrid journeys={related} />
          </div>
        </section>
      )}
    </article>
  );
}
