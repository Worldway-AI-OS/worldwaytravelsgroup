import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { searchViatorProducts } from "@/lib/viator.functions";
import { Field, inputClass } from "./search-form";

type Product = {
  productCode: string;
  title: string;
  description: string;
  image: string | null;
  rating: number | null;
  reviewCount: number;
  price: number | null;
  currency: string;
  durationLabel: string | null;
  flags: string[];
  productUrl: string | null;
};

type SearchResult = {
  ok: boolean;
  status: number;
  error?: string;
  configured: boolean;
  environment: "sandbox" | "production";
  destination?: { id: number; name: string } | null;
  totalCount: number;
  page: number;
  pageSize: number;
  products: Product[];
  mode?: "search" | "catalogue";
  hasMore?: boolean;
};

const PAGE_SIZE = 24;

const SORTS: { value: string; label: string }[] = [
  { value: "DEFAULT", label: "Recommended" },
  { value: "TRAVELER_RATING", label: "Traveller rating" },
  { value: "PRICE", label: "Price" },
  { value: "ITINERARY_DURATION", label: "Duration" },
];

function money(price: number | null, currency: string) {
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

export function ViatorProducts({ initialDestination = "" }: { initialDestination?: string }) {
  const runSearch = useServerFn(searchViatorProducts);
  const [destination, setDestination] = useState(initialDestination);
  const [startDate, setStartDate] = useState("");
  const [sort, setSort] = useState("DEFAULT");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (nextPage: number, term: string, date: string, sortKey: string) => {
      setLoading(true);
      setError(null);
      try {
        const res = (await runSearch({
          data: {
            destination: term || undefined,
            q: term || undefined,
            startDate: date || undefined,
            sort: sortKey as never,
            order: sortKey === "PRICE" ? "ASCENDING" : "DESCENDING",
            page: nextPage,
            pageSize: PAGE_SIZE,
            currency: "USD",
          },
        })) as SearchResult;
        setResult(res);
        if (!res.ok) setError(res.error ?? "Viator request failed.");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unexpected error");
      } finally {
        setLoading(false);
      }
    },
    [runSearch],
  );

  useEffect(() => {
    void load(1, initialDestination, "", "DEFAULT");
  }, [load, initialDestination]);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPage(1);
    void load(1, destination, startDate, sort);
  }

  function goto(next: number) {
    setPage(next);
    void load(next, destination, startDate, sort);
    if (typeof window !== "undefined") window.scrollTo({ top: 320, behavior: "smooth" });
  }

  const pageCount = result ? Math.max(1, Math.ceil(result.totalCount / PAGE_SIZE)) : 1;
  const notConfigured = result && result.configured === false;

  return (
    <>
      <section className="mx-auto -mt-16 max-w-6xl px-6">
        <div className="rounded-2xl border border-border/60 bg-card/80 p-6 shadow-2xl backdrop-blur-xl md:p-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs uppercase tracking-[0.3em] text-primary">
              Viator experiences
            </div>
            {result ? (
              <span className="rounded-full border border-border/60 px-3 py-1 text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
                {result.configured
                  ? `Live · ${result.environment}`
                  : "Awaiting production key"}
              </span>
            ) : null}
          </div>
          <form onSubmit={onSubmit} className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Field label="Destination">
                <input
                  className={inputClass}
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="All destinations — Paris, Kyoto, Marrakech…"
                />
              </Field>
              <Field label="Date">
                <input
                  type="date"
                  className={inputClass}
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </Field>
              <Field label="Sort">
                <select
                  className={inputClass}
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  {SORTS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-full bg-primary px-8 py-3 text-xs uppercase tracking-[0.3em] text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
                >
                  {loading ? "Searching…" : "Search"}
                </button>
              </div>
            </div>
          </form>
        </div>
      </section>

      <section className="mx-auto mt-12 max-w-6xl px-6 pb-24">
        {result?.ok ? (
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-serif text-2xl text-foreground">
              {result.destination?.name
                ? `Experiences in ${result.destination.name}`
                : result.mode === "catalogue"
                  ? "The complete Viator catalogue"
                  : "Experiences"}
            </h2>
            <p className="text-xs uppercase tracking-[0.25em] text-muted-foreground">
              {result.mode === "catalogue"
                ? `All destinations · 400,000+ experiences · page ${result.page}`
                : `${result.totalCount.toLocaleString()} products · page ${result.page} of ${pageCount}`}
            </p>
          </div>
        ) : null}

        {notConfigured ? (
          <div className="rounded-2xl border border-primary/40 bg-primary/5 p-6 text-sm text-muted-foreground">
            <p className="mb-1 font-medium text-foreground">Viator connector awaiting credentials</p>
            <p>
              Add the Viator API key as the backend secret <code>VIATOR_API_KEY</code> (and set{" "}
              <code>VIATOR_API_ENV=production</code> once the production key is issued). The full
              Viator catalogue then loads here with no further code changes.
            </p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-6 text-sm text-destructive-foreground">
            {error}
          </div>
        ) : null}

        {loading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : null}

        {!loading && result?.ok && result.products.length === 0 ? (
          <div className="rounded-2xl border border-border/60 bg-card/60 p-8 text-center text-sm text-muted-foreground">
            No experiences matched that search. Try another destination or date.
          </div>
        ) : null}

        {!loading && result?.products.length ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {result.products.map((p) => (
              <article
                key={p.productCode}
                className="group overflow-hidden rounded-2xl border border-border/60 bg-card/70 transition-colors hover:border-primary/50"
              >
                <div className="aspect-[4/3] overflow-hidden bg-muted/30">
                  {p.image ? (
                    <img
                      src={p.image}
                      alt={p.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  ) : null}
                </div>
                <div className="space-y-3 p-5">
                  <h3 className="font-serif text-lg leading-snug text-foreground">{p.title}</h3>
                  <p className="line-clamp-2 text-sm text-muted-foreground">{p.description}</p>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    {p.rating ? (
                      <span className="text-primary">
                        ★ {p.rating.toFixed(1)}{" "}
                        <span className="text-muted-foreground">({p.reviewCount})</span>
                      </span>
                    ) : null}
                    {p.durationLabel ? <span>{p.durationLabel}</span> : null}
                    {p.flags.includes("FREE_CANCELLATION") ? <span>Free cancellation</span> : null}
                  </div>
                  <div className="flex items-center justify-between border-t border-border/50 pt-3">
                    <span className="text-sm text-foreground">
                      From {money(p.price, p.currency)}
                    </span>
                    {p.productUrl ? (
                      <a
                        href={p.productUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-full border border-primary/50 px-4 py-1.5 text-[10px] uppercase tracking-[0.25em] text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                      >
                        View
                      </a>
                    ) : null}
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : null}

        {result?.ok && (pageCount > 1 || result.hasMore) ? (
          <div className="mt-10 flex items-center justify-center gap-4">
            <button
              onClick={() => goto(page - 1)}
              disabled={page <= 1 || loading}
              className="rounded-full border border-border/60 px-5 py-2 text-xs uppercase tracking-[0.25em] text-muted-foreground disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-xs uppercase tracking-[0.25em] text-muted-foreground">
              {result.mode === "catalogue" ? `Page ${page}` : `${page} / ${pageCount}`}
            </span>
            <button
              onClick={() => goto(page + 1)}
              disabled={loading || (result.mode === "catalogue" ? !result.hasMore : page >= pageCount)}
              className="rounded-full border border-border/60 px-5 py-2 text-xs uppercase tracking-[0.25em] text-muted-foreground disabled:opacity-40"
            >
              Next
            </button>
          </div>
        ) : null}
      </section>
    </>
  );
}
