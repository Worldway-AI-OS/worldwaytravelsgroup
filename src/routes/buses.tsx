import { createFileRoute } from "@tanstack/react-router";
import { PageShell, PageHero } from "@/components/search-shell";
import { SearchForm, Field, inputClass } from "@/components/search-form";
import { searchBuses } from "@/lib/wwl.functions";

export const Route = createFileRoute("/buses")({
  head: () => ({
    meta: [
      { title: "Coach & Bus — Worldway Travels Group" },
      { name: "description", content: "Executive coaches and private group transportation." },
    ],
  }),
  component: BusesPage,
});

function BusesPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow="Coach & Bus"
        title="Move your group in comfort."
        subtitle="Executive coaches, minibuses, and private group fleets."
        image="https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=2000&q=80"
      />
      <SearchForm
        title="Bus Search"
        fn={searchBuses}
        buildPayload={(f) => ({
          origin: f.get("origin"),
          destination: f.get("destination"),
          date: f.get("date"),
          passengers: Number(f.get("passengers") || 10),
        })}
      >
        <Field label="From"><input name="origin" required placeholder="Rome" className={inputClass} /></Field>
        <Field label="To"><input name="destination" required placeholder="Florence" className={inputClass} /></Field>
        <Field label="Date"><input type="date" name="date" required className={inputClass} /></Field>
        <Field label="Passengers"><input type="number" min={1} defaultValue={10} name="passengers" className={inputClass} /></Field>
      </SearchForm>
    </PageShell>
  );
}