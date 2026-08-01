import { createFileRoute } from "@tanstack/react-router";
import { PageShell, PageHero } from "@/components/search-shell";
import { SearchForm, Field, inputClass } from "@/components/search-form";
import { searchActivities } from "@/lib/wwl.functions";
import { LocationAutocomplete } from "@/components/location-autocomplete";

export const Route = createFileRoute("/activities")({
  head: () => ({
    meta: [
      { title: "Activities — Worldway Travels Group" },
      { name: "description", content: "Private tours, tastings, and access-only experiences." },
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
      <SearchForm
        title="Activity Search"
        fn={searchActivities}
        buildPayload={(f) => ({
          destination: f.get("destination"),
          date: f.get("date"),
          category: f.get("category"),
          travelers: Number(f.get("guests") || 2),
        })}
      >
        <Field label="Destination">
          <LocationAutocomplete
            name="destination"
            kind="cities"
            required
            placeholder="Kyoto, Marrakech…"
          />
        </Field>
        <Field label="Date">
          <input type="date" name="date" required className={inputClass} />
        </Field>
        <Field label="Category">
          <select name="category" className={inputClass} defaultValue="cultural">
            <option value="cultural">Cultural</option>
            <option value="culinary">Culinary</option>
            <option value="adventure">Adventure</option>
            <option value="wellness">Wellness</option>
          </select>
        </Field>
        <Field label="Guests">
          <input type="number" min={1} defaultValue={2} name="guests" className={inputClass} />
        </Field>
      </SearchForm>
    </PageShell>
  );
}
