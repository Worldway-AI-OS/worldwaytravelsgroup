import { createFileRoute } from "@tanstack/react-router";
import { PageShell, PageHero } from "@/components/search-shell";
import { SearchForm, Field, inputClass } from "@/components/search-form";
import { searchTransfers } from "@/lib/wwl.functions";

export const Route = createFileRoute("/transfers")({
  head: () => ({
    meta: [
      { title: "Transfers — Worldway Travels Group" },
      { name: "description", content: "Chauffeured black-car and armored transfers, city to tarmac." },
    ],
  }),
  component: TransfersPage,
});

function TransfersPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow="Transfers"
        title="Kerb to cabin, seamlessly."
        subtitle="Chauffeured saloons, SUVs, and armored fleets on request."
        image="https://images.unsplash.com/photo-1553440569-bcc63803a83d?auto=format&fit=crop&w=2000&q=80"
      />
      <SearchForm
        title="Transfer Search"
        fn={searchTransfers}
        buildPayload={(f) => ({
          pickup: f.get("pickup"),
          dropoff: f.get("dropoff"),
          pickup_at: f.get("pickup_at"),
          passengers: Number(f.get("passengers") || 2),
          vehicle_class: f.get("vehicle_class"),
        })}
      >
        <Field label="Pickup"><input name="pickup" required placeholder="LHR Terminal 5" className={inputClass} /></Field>
        <Field label="Dropoff"><input name="dropoff" required placeholder="Claridge's" className={inputClass} /></Field>
        <Field label="Pickup Time"><input type="datetime-local" name="pickup_at" required className={inputClass} /></Field>
        <Field label="Passengers"><input type="number" min={1} defaultValue={2} name="passengers" className={inputClass} /></Field>
        <Field label="Vehicle Class">
          <select name="vehicle_class" className={inputClass} defaultValue="luxury">
            <option value="business">Business Saloon</option>
            <option value="luxury">Luxury Saloon</option>
            <option value="suv">Luxury SUV</option>
            <option value="van">Executive Van</option>
          </select>
        </Field>
      </SearchForm>
    </PageShell>
  );
}