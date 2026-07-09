import { createFileRoute } from "@tanstack/react-router";
import { PageShell, PageHero } from "@/components/search-shell";
import { SearchForm, Field, inputClass } from "@/components/search-form";
import { searchFlights } from "@/lib/wwl.functions";
import { LocationAutocomplete } from "@/components/location-autocomplete";

export const Route = createFileRoute("/flights")({
  head: () => ({
    meta: [
      { title: "Flights — Worldway Travels Group" },
      { name: "description", content: "Search first-class and business itineraries curated by Worldway." },
    ],
  }),
  component: FlightsPage,
});

function FlightsPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow="Flights"
        title="First-class itineraries, quietly arranged."
        subtitle="Search partner fares across the world's finest cabins."
        image="https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=2000&q=80"
      />
      <SearchForm
        title="Flight Search"
        fn={searchFlights}
        buildPayload={(f) => ({
          origin: f.get("origin"),
          destination: f.get("destination"),
          depart_date: f.get("depart_date"),
          return_date: f.get("return_date") || undefined,
          passengers: Number(f.get("passengers") || 1),
          cabin: f.get("cabin"),
        })}
      >
        <Field label="From"><LocationAutocomplete name="origin" kind="airports" required placeholder="JFK, London Heathrow…" /></Field>
        <Field label="To"><LocationAutocomplete name="destination" kind="airports" required placeholder="LHR, Paris CDG…" /></Field>
        <Field label="Departure"><input type="date" name="depart_date" required className={inputClass} /></Field>
        <Field label="Return"><input type="date" name="return_date" className={inputClass} /></Field>
        <Field label="Passengers"><input type="number" min={1} defaultValue={1} name="passengers" className={inputClass} /></Field>
        <Field label="Cabin">
          <select name="cabin" className={inputClass} defaultValue="business">
            <option value="economy">Economy</option>
            <option value="premium_economy">Premium Economy</option>
            <option value="business">Business</option>
            <option value="first">First</option>
          </select>
        </Field>
      </SearchForm>
    </PageShell>
  );
}