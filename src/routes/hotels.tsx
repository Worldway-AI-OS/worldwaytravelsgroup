import { createFileRoute } from "@tanstack/react-router";
import { PageShell, PageHero } from "@/components/search-shell";
import { SearchForm, Field, inputClass } from "@/components/search-form";
import { searchHotels } from "@/lib/wwl.functions";
import { LocationAutocomplete } from "@/components/location-autocomplete";

export const Route = createFileRoute("/hotels")({
  head: () => ({
    meta: [
      { title: "Hotels — Worldway Travels Group" },
      { name: "description", content: "Five-star residences, private villas, and heritage estates." },
    ],
  }),
  component: HotelsPage,
});

function HotelsPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow="Hotels & Residences"
        title="Sleep somewhere unforgettable."
        subtitle="Curated palaces, villas, and design hotels around the world."
        image="https://images.unsplash.com/photo-1445019980597-93fa8acb246c?auto=format&fit=crop&w=2000&q=80"
      />
      <SearchForm
        title="Hotel Search"
        fn={searchHotels}
        buildPayload={(f) => ({
          destination: f.get("destination"),
          check_in: f.get("check_in"),
          check_out: f.get("check_out"),
          guests: Number(f.get("guests") || 2),
          rooms: Number(f.get("rooms") || 1),
        })}
      >
        <Field label="Destination"><LocationAutocomplete name="destination" kind="cities" required placeholder="Positano, Kyoto…" /></Field>
        <Field label="Check In"><input type="date" name="check_in" required className={inputClass} /></Field>
        <Field label="Check Out"><input type="date" name="check_out" required className={inputClass} /></Field>
        <Field label="Guests"><input type="number" min={1} defaultValue={2} name="guests" className={inputClass} /></Field>
        <Field label="Rooms"><input type="number" min={1} defaultValue={1} name="rooms" className={inputClass} /></Field>
      </SearchForm>
    </PageShell>
  );
}