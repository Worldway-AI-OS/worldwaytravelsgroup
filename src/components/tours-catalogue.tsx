import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { searchTourCatalogue } from "@/lib/tours.functions";
import { Field, inputClass } from "./search-form";
import { BrowseSection, DealsSection, useTourTaxonomy } from "./tours-browse";

type Tour = {
  id: string;
  name: string;
  slug: string;
  productLine: string;
  description: string;
  image: string | null;
  region: string | null;
  countries: string[];
  categories: string[];
  fromPrice: number | null;
  currency: string;
  departuresStart: string | null;
  departuresEnd: string | null;
};

type Result = {
  ok: boolean;
  status: number;
  error?: string;
  configured: boolean;
  environment: "sandbox" | "production";
  totalCount: number;
  page: number;
  pageSize: number;
  currency: string;
  tours: Tour[];
  hasMore: boolean;
};

const PAGE_SIZE = 24;

export function money(price: number | null, currency: string) {
  if (price == null) return "On request";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(price);
}

function SkeletonCard() {
  return (
    <div className="animate-pulse overflow-hidden rounded-2xl border border-border/60 bg-card/60">
      <div className="aspect-[4/3] w-full bg-muted/40" />
      <div className="space-y-3 p-5">
        <div className="h-3 w-2/3 rounded bg-muted/40" />
        <div className="h-3 w-1/3 rounded bg-muted/30" />
      </div>
    </div>
  );
}

export function ToursCatalogue({ initialQuery = "" }: { initialQuery?: string }) {
  const run = useServerFn(searchTourCatalogue);
  const [q, setQ] = useState(initialQuery);
  const [country, setCountry] = useState("");
  const [region, setRegion] = useState("");
  const [style, setStyle] = useState("");
  const [interest, setInterest] = useState("");
  const [sort, setSort] = useState<"NAME" | "PRICE" | "DEPARTURE">("DEPARTURE");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const taxonomy = useTourTaxonomy();

  const load = useCallback(
    async (
      nextPage: number,
      term: string,
      ctry: string,
      sortKey: string,
      reg = "",
      cat = "",
    ) => {
      setLoading(true);
      setError(null);
      try {
        const res = (await run({
          data: {
            q: term || undefined,
            country: ctry || undefined,
            region: reg || undefined,
            category: cat || undefined,
            page: nextPage,
            pageSize: PAGE_SIZE,
            currency: "USD",
            sort: sortKey as never,
          },
        })) as Result;
        setResult(res);
        if (!res.ok) setError(res.error ?? "Tour search failed.");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unexpected error");
      } finally {
        setLoading(false);
      }
    },
    [run],
  );

  useEffect(() => {
    void load(1, initialQuery, "", "DEPARTURE");
  }, [load, initialQuery]);

  const category = style || interest;

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPage(1);
    void load(1, q, country, sort, region, category);
  }

  function applyFacet(next: { region?: string; style?: string; interest?: string; country?: string }) {
    const nextRegion = next.region ?? region;
    const nextStyle = next.style ?? style;
    const nextInterest = next.interest ?? interest;
    const nextCountry = next.country ?? country;
    setRegion(nextRegion);
    setStyle(nextStyle);
    setInterest(nextInterest);
    setCountry(nextCountry);
    setPage(1);
    void load(1, q, nextCountry, sort, nextRegion, nextStyle || nextInterest);
    if (typeof window !== "undefined") window.scrollTo({ top: 320, behavior: "smooth" });
  }

  function goto(next: number) {
    setPage(next);
    void load(next, q, country, sort, region, category);
    if (typeof window !== "undefined") window.scrollTo({ top: 320, behavior: "smooth" });
  }

  const pageCount = result ? Math.max(1, Math.ceil(result.totalCount / PAGE_SIZE)) : 1;
  const notConfigured = result && result.configured === false;

  return (
    <>
      <section className="mx-auto -mt-16 max-w-6xl px-6">
        <div className="rounded-2xl border border-border/60 bg-card/80 p-6 shadow-2xl backdrop-blur-xl md:p-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs uppercase tracking-[0.3em] text-primary">Tour search</div>
            {result?.ok ? (
              <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                {result.totalCount.toLocaleString()} tours · page {result.page} of {pageCount}
              </div>
            ) : null}
          </div>
          <form onSubmit={onSubmit} className="grid gap-4 md:grid-cols-[2fr_1.4fr_1fr_auto]">
            <Field label="Tour or destination">
              <input
                className={inputClass}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Peru, Kilimanjaro, Vietnam…"
              />
            </Field>
            <Field label="Country">
              <input
                className={inputClass}
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="Japan"
              />
            </Field>
            <Field label="Sort">
              <select
                className={inputClass}
                value={sort}
                onChange={(e) => setSort(e.target.value as typeof sort)}
              >
                <option value="DEPARTURE">Next departures</option>
                <option value="NAME">Name A–Z</option>
                <option value="PRICE">Lowest price</option>
              </select>
            </Field>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full border border-primary/50 bg-primary/10 px-6 py-2.5 text-[10px] uppercase tracking-[0.28em] text-primary transition-colors hover:bg-primary hover:text-primary-foreground disabled:opacity-50"
              >
                {loading ? "Searching" : "Search"}
              </button>
            </div>
          </form>
        </div>
      </section>

      {taxonomy ? (
        <>
          <BrowseSection
            eyebrow="Destinations"
            title="Browse by region"
            entries={taxonomy.regions}
            active={region}
            onSelect={(v) => applyFacet({ region: v })}
            limit={12}
          />
          <BrowseSection
            eyebrow="Destinations"
            title="Browse by country"
            intro="Every country with live, bookable departures in the operator catalogue."
            entries={taxonomy.countries}
            active={country}
            onSelect={(v) => applyFacet({ country: v })}
            limit={28}
          />
          <BrowseSection
            eyebrow="Travel style"
            title="Choose how you travel"
            entries={taxonomy.travelStyles}
            active={style}
            onSelect={(v) => applyFacet({ style: v, interest: "" })}
            limit={20}
          />
          <BrowseSection
            eyebrow="Interests"
            title="Explore by interest"
            entries={taxonomy.interests}
            active={interest}
            onSelect={(v) => applyFacet({ interest: v, style: "" })}
            limit={20}
          />
          <BrowseSection
            eyebrow="Comfort"
            title="Service level"
            entries={taxonomy.serviceLevels}
            active={style}
            onSelect={(v) => applyFacet({ style: v, interest: "" })}
            limit={10}
          />
          <BrowseSection
            eyebrow="Activity level"
            title="Physical grading"
            entries={taxonomy.physicalGrading}
            active={style}
            onSelect={(v) => applyFacet({ style: v, interest: "" })}
            limit={10}
          />
        </>
      ) : null}

      <DealsSection />

      <section id="tour-results" className="mx-auto max-w-6xl px-6 py-14">
        {notConfigured ? (
          <div className="rounded-2xl border border-primary/30 bg-primary/5 p-8 text-sm text-muted-foreground">
            <div className="mb-2 text-xs uppercase tracking-[0.3em] text-primary">
              Awaiting production credentials
            </div>
            The tour catalogue connector is installed. Add the agency code and production keys to
            stream every multi-day journey with live pricing, availability and booking.
          </div>
        ) : null}

        {error && !notConfigured ? (
          <div className="mb-8 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
            {error}
          </div>
        ) : null}

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
            : (result?.tours ?? []).map((t) => (
                <Link
                  key={t.id}
                  to="/tours/journey/$id"
                  params={{ id: t.id }}
                  className="group overflow-hidden rounded-2xl border border-border/60 bg-card/70 transition-colors hover:border-primary/50"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-muted/30">
                    {t.image ? (
                      <img
                        src={t.image}
                        alt={t.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    ) : null}
                  </div>
                  <div className="space-y-3 p-5">
                    <div className="text-[10px] uppercase tracking-[0.24em] text-primary">
                      {t.region ?? t.countries[0] ?? t.categories[0] ?? "Guided journey"}
                    </div>
                    <h3 className="font-serif text-lg leading-snug text-foreground">{t.name}</h3>
                    <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                      {t.description}
                    </p>
                    <div className="flex items-center justify-between border-t border-border/50 pt-3 text-[11px] uppercase tracking-[0.18em]">
                      <span className="text-muted-foreground">
                        {t.departuresStart
                          ? `Next ${new Date(t.departuresStart).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}`
                          : "Guided"}
                      </span>
                      <span className="text-primary">{money(t.fromPrice, t.currency)}</span>
                    </div>
                  </div>
                </Link>
              ))}
        </div>

        {result?.ok && result.tours.length === 0 && !loading ? (
          <p className="text-sm text-muted-foreground">
            No tours matched that search. Try a country or a broader keyword.
          </p>
        ) : null}

        {result?.ok && pageCount > 1 ? (
          <div className="mt-12 flex items-center justify-center gap-4">
            <button
              onClick={() => goto(Math.max(1, page - 1))}
              disabled={page <= 1 || loading}
              className="rounded-full border border-border/60 px-5 py-2 text-[10px] uppercase tracking-[0.24em] text-muted-foreground disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
              {page} / {pageCount}
            </span>
            <button
              onClick={() => goto(page + 1)}
              disabled={!result.hasMore || loading}
              className="rounded-full border border-primary/50 px-5 py-2 text-[10px] uppercase tracking-[0.24em] text-primary disabled:opacity-40"
            >
              Next
            </button>
          </div>
        ) : null}
      </section>
    </>
  );
}
