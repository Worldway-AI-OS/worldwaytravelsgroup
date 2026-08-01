// Server-only Viator Partner API v2 client.
// Auth: `exp-api-key` header. Sandbox and production share the same contract,
// only the base URL differs (VIATOR_API_ENV=sandbox|production).

export type ViatorProduct = {
  productCode: string;
  title: string;
  description: string;
  image: string | null;
  rating: number | null;
  reviewCount: number;
  price: number | null;
  currency: string;
  durationMinutes: number | null;
  durationLabel: string | null;
  confirmationType: string | null;
  flags: string[];
  destinationIds: number[];
  productUrl: string | null;
};

export type ViatorSearchResult = {
  ok: boolean;
  status: number;
  error?: string;
  configured: boolean;
  environment: "sandbox" | "production";
  destination?: { id: number; name: string } | null;
  totalCount: number;
  page: number;
  pageSize: number;
  currency: string;
  products: ViatorProduct[];
  /** "search" = destination/keyword scoped, "catalogue" = full worldwide catalogue walk */
  mode?: "search" | "catalogue";
  hasMore?: boolean;
};

const PROD_BASE = "https://api.viator.com/partner";
const SANDBOX_BASE = "https://api.sandbox.viator.com/partner";

export function viatorEnvironment(): "sandbox" | "production" {
  return process.env.VIATOR_API_ENV === "production" ? "production" : "sandbox";
}

export function viatorConfigured(): boolean {
  return Boolean(process.env.VIATOR_API_KEY);
}

function headers(): Record<string, string> | null {
  const key = process.env.VIATOR_API_KEY;
  if (!key) return null;
  return {
    "exp-api-key": key,
    Accept: "application/json;version=2.0",
    "Accept-Language": "en-US",
    "Content-Type": "application/json",
  };
}

async function viatorFetch<T>(
  path: string,
  init: { method: "GET" | "POST"; body?: unknown },
): Promise<{ ok: boolean; status: number; error?: string; data?: T }> {
  const h = headers();
  if (!h) return { ok: false, status: 503, error: "Viator API key not configured." };
  const base = viatorEnvironment() === "production" ? PROD_BASE : SANDBOX_BASE;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(`${base}${path}`, {
      method: init.method,
      headers: h,
      body: init.body ? JSON.stringify(init.body) : undefined,
      signal: controller.signal,
    });
    const text = await res.text();
    let json: unknown = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    if (!res.ok) {
      const msg =
        (json as { message?: string; errorMessage?: string } | null)?.message ??
        (json as { errorMessage?: string } | null)?.errorMessage ??
        `Viator responded ${res.status}`;
      return { ok: false, status: res.status, error: msg };
    }
    return { ok: true, status: res.status, data: json as T };
  } catch (err) {
    return {
      ok: false,
      status: 502,
      error: err instanceof Error ? err.message : "Viator request failed",
    };
  } finally {
    clearTimeout(timer);
  }
}

// ---------- destination taxonomy (cached in module memory) ----------

type RawDestination = {
  destinationId: number;
  name: string;
  type?: string;
  parentDestinationId?: number;
  lookupId?: string;
};

let destinationCache: { at: number; rows: RawDestination[] } | null = null;
const DEST_TTL_MS = 12 * 60 * 60 * 1000;

export async function viatorDestinations(): Promise<RawDestination[]> {
  if (destinationCache && Date.now() - destinationCache.at < DEST_TTL_MS) {
    return destinationCache.rows;
  }
  const res = await viatorFetch<{ destinations?: RawDestination[] }>("/destinations", {
    method: "GET",
  });
  const rows = res.data?.destinations ?? [];
  if (rows.length) destinationCache = { at: Date.now(), rows };
  return rows;
}

export async function resolveDestination(query: string): Promise<RawDestination | null> {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  const rows = await viatorDestinations();
  if (!rows.length) return null;
  const exact = rows.find((r) => r.name.toLowerCase() === q);
  if (exact) return exact;
  const starts = rows.filter((r) => r.name.toLowerCase().startsWith(q));
  if (starts.length) {
    return (
      starts.find((r) => r.type === "CITY") ??
      starts.find((r) => r.type === "REGION") ??
      starts[0]
    );
  }
  const contains = rows.filter((r) => r.name.toLowerCase().includes(q));
  return contains.find((r) => r.type === "CITY") ?? contains[0] ?? null;
}

export async function suggestDestinations(query: string, limit = 8) {
  const q = query.trim().toLowerCase();
  const rows = await viatorDestinations();
  const hits = q ? rows.filter((r) => r.name.toLowerCase().includes(q)) : rows.slice(0, limit);
  return hits
    .sort((a, b) => (a.type === "CITY" ? -1 : 1) - (b.type === "CITY" ? -1 : 1))
    .slice(0, limit)
    .map((r) => ({ id: r.destinationId, name: r.name, type: r.type ?? "" }));
}

// ---------- normalisation ----------

type RawProduct = {
  productCode?: string;
  title?: string;
  description?: string;
  status?: string;
  images?: {
    variants?: { url?: string; width?: number; height?: number }[];
    isCover?: boolean;
  }[];
  reviews?: { combinedAverageRating?: number; totalReviews?: number };
  duration?: {
    fixedDurationInMinutes?: number;
    variableDurationFromMinutes?: number;
    variableDurationToMinutes?: number;
  };
  pricing?: { summary?: { fromPrice?: number; fromPriceBeforeDiscount?: number }; currency?: string };
  productUrl?: string;
  flags?: string[];
  confirmationType?: string;
  destinations?: { ref?: string; primary?: boolean }[];
};

function pickImage(p: RawProduct): string | null {
  const imgs = p.images ?? [];
  const cover = imgs.find((i) => i.isCover) ?? imgs[0];
  const variants = (cover?.variants ?? []).filter((v) => v.url);
  if (!variants.length) return null;
  const wide = variants
    .slice()
    .sort((a, b) => (b.width ?? 0) - (a.width ?? 0))
    .find((v) => (v.width ?? 0) <= 900);
  return (wide ?? variants[0]).url ?? null;
}

function durationLabel(minutes: number | null): string | null {
  if (!minutes) return null;
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h >= 24) {
    const d = Math.round(h / 24);
    return `${d} day${d > 1 ? "s" : ""}`;
  }
  return m ? `${h}h ${m}m` : `${h}h`;
}

export function normaliseProduct(p: RawProduct, fallbackCurrency: string): ViatorProduct {
  const minutes =
    p.duration?.fixedDurationInMinutes ?? p.duration?.variableDurationToMinutes ?? null;
  return {
    productCode: p.productCode ?? "",
    title: p.title ?? "Untitled experience",
    description: p.description ?? "",
    image: pickImage(p),
    rating: p.reviews?.combinedAverageRating ?? null,
    reviewCount: p.reviews?.totalReviews ?? 0,
    price: p.pricing?.summary?.fromPrice ?? null,
    currency: p.pricing?.currency ?? fallbackCurrency,
    durationMinutes: minutes,
    durationLabel: durationLabel(minutes),
    confirmationType: p.confirmationType ?? null,
    flags: p.flags ?? [],
    destinationIds: (p.destinations ?? [])
      .map((d) => Number(d.ref))
      .filter((n) => Number.isFinite(n)),
    productUrl: p.productUrl ?? null,
  };
}

// ---------- search ----------

// ---------- full worldwide catalogue (all ~400k+ active products) ----------
// Viator exposes the complete catalogue only through the ingestion endpoint
// `/products/modified-since`, which is cursor-paged. We cache the cursor chain
// in module memory so page N is reachable without re-walking from the start.

const CATALOGUE_PAGE_SIZE = 24;
// cursorChain[i] = cursor that returns catalogue page i+1 ("" = first page)
let cursorChain: string[] = [""];
let cursorChainAt = 0;
const CURSOR_TTL_MS = 6 * 60 * 60 * 1000;
// Hard cap on cursor walks per request so a deep page never hangs the worker.
const MAX_WALK_STEPS = 8;

type ModifiedSinceResponse = { products?: RawProduct[]; nextCursor?: string };

async function fetchCataloguePage(cursor: string, count: number) {
  const qs = new URLSearchParams({ count: String(count) });
  if (cursor) qs.set("cursor", cursor);
  return viatorFetch<ModifiedSinceResponse>(`/products/modified-since?${qs.toString()}`, {
    method: "GET",
  });
}

export async function browseFullCatalogue(
  page: number,
  pageSize: number,
  currency: string,
): Promise<ViatorSearchResult> {
  const base: ViatorSearchResult = {
    ok: false,
    status: 502,
    configured: viatorConfigured(),
    environment: viatorEnvironment(),
    totalCount: 0,
    page,
    pageSize,
    currency,
    products: [],
    destination: null,
    mode: "catalogue",
  };

  if (Date.now() - cursorChainAt > CURSOR_TTL_MS) {
    cursorChain = [""];
    cursorChainAt = Date.now();
  }

  // Walk forward until we have a cursor for the requested page.
  let steps = 0;
  while (cursorChain.length < page && steps < MAX_WALK_STEPS) {
    const from = cursorChain[cursorChain.length - 1];
    const res = await fetchCataloguePage(from, pageSize);
    if (!res.ok) return { ...base, status: res.status, error: res.error };
    const next = res.data?.nextCursor;
    if (!next) break;
    cursorChain.push(next);
    steps += 1;
  }

  const cursor = cursorChain[Math.min(page, cursorChain.length) - 1] ?? "";
  const res = await fetchCataloguePage(cursor, pageSize);
  if (!res.ok) return { ...base, status: res.status, error: res.error };

  const rows = (res.data?.products ?? []).filter(
    (p) => !p.status || p.status.toUpperCase() === "ACTIVE",
  );
  const nextCursor = res.data?.nextCursor;
  if (nextCursor && cursorChain.length === page) cursorChain.push(nextCursor);
  const hasMore = Boolean(nextCursor) && rows.length > 0;

  return {
    ...base,
    ok: true,
    status: 200,
    hasMore,
    // The ingestion feed reports no grand total; expose a forward-only count so
    // pagination stays honest instead of inventing a page count.
    totalCount: (page - 1) * pageSize + rows.length + (hasMore ? pageSize : 0),
    products: rows.map((p) => normaliseProduct(p, currency)),
  };
}

export type ViatorSearchInput = {
  destination?: string;
  destinationId?: number;
  q?: string;
  startDate?: string;
  endDate?: string;
  priceMin?: number;
  priceMax?: number;
  tags?: number[];
  flags?: string[];
  sort?: "DEFAULT" | "PRICE" | "TRAVELER_RATING" | "ITINERARY_DURATION" | "REVIEW_AVG_RATING";
  order?: "ASCENDING" | "DESCENDING";
  page?: number;
  pageSize?: number;
  currency?: string;
};

export async function searchViator(input: ViatorSearchInput): Promise<ViatorSearchResult> {
  const environment = viatorEnvironment();
  const page = Math.max(1, input.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, input.pageSize ?? 24));
  const currency = input.currency ?? "USD";
  const base: ViatorSearchResult = {
    ok: false,
    status: 503,
    configured: viatorConfigured(),
    environment,
    totalCount: 0,
    page,
    pageSize,
    currency,
    products: [],
    destination: null,
  };
  if (!viatorConfigured()) {
    return { ...base, error: "Viator API key not configured." };
  }

  let dest: RawDestination | null = null;
  if (input.destinationId) {
    dest = { destinationId: input.destinationId, name: input.destination ?? "" };
  } else if (input.destination) {
    dest = await resolveDestination(input.destination);
  }

  // No destination and no keyword → browse the complete worldwide catalogue.
  if (!dest && !(input.q || input.destination || "").trim()) {
    return browseFullCatalogue(page, pageSize || CATALOGUE_PAGE_SIZE, currency);
  }

  const start = (page - 1) * pageSize + 1;

  // Destination-scoped browsing uses /products/search (full catalogue + filters).
  if (dest) {
    const body: Record<string, unknown> = {
      filtering: {
        destination: String(dest.destinationId),
        ...(input.startDate ? { startDate: input.startDate } : {}),
        ...(input.endDate ? { endDate: input.endDate } : {}),
        ...(input.tags?.length ? { tags: input.tags } : {}),
        ...(input.flags?.length ? { flags: input.flags } : {}),
        ...(input.priceMin != null ? { lowestPrice: input.priceMin } : {}),
        ...(input.priceMax != null ? { highestPrice: input.priceMax } : {}),
      },
      sorting:
        input.sort && input.sort !== "DEFAULT"
          ? { sort: input.sort, order: input.order ?? "DESCENDING" }
          : { sort: "DEFAULT" },
      pagination: { start, count: pageSize },
      currency,
    };
    const res = await viatorFetch<{ products?: RawProduct[]; totalCount?: number }>(
      "/products/search",
      { method: "POST", body },
    );
    if (!res.ok) return { ...base, status: res.status, error: res.error };
    return {
      ...base,
      ok: true,
      status: 200,
      mode: "search",
      destination: { id: dest.destinationId, name: dest.name || (input.destination ?? "") },
      totalCount: res.data?.totalCount ?? res.data?.products?.length ?? 0,
      products: (res.data?.products ?? []).map((p) => normaliseProduct(p, currency)),
    };
  }

  // Free-text fallback when the destination cannot be resolved.
  const term = (input.q || input.destination || "").trim();
  if (!term) return { ...base, status: 400, error: "Enter a destination or keyword." };
  const res = await viatorFetch<{
    products?: { totalCount?: number; results?: RawProduct[] };
  }>("/search/freetext", {
    method: "POST",
    body: {
      searchTerm: term,
      currency,
      productFiltering: {
        ...(input.startDate || input.endDate
          ? { dateRange: { from: input.startDate, to: input.endDate } }
          : {}),
        ...(input.priceMin != null ? { lowestPrice: input.priceMin } : {}),
        ...(input.priceMax != null ? { highestPrice: input.priceMax } : {}),
        ...(input.flags?.length ? { flags: input.flags } : {}),
      },
      ...(input.sort && input.sort !== "DEFAULT"
        ? { productSorting: { sort: input.sort, order: input.order ?? "DESCENDING" } }
        : {}),
      searchTypes: [{ searchType: "PRODUCTS", pagination: { start, count: pageSize } }],
    },
  });
  if (!res.ok) return { ...base, status: res.status, error: res.error };
  return {
    ...base,
    ok: true,
    status: 200,
    mode: "search",
    totalCount: res.data?.products?.totalCount ?? 0,
    products: (res.data?.products?.results ?? []).map((p) => normaliseProduct(p, currency)),
  };
}

export async function viatorProductDetail(code: string, currency = "USD") {
  const res = await viatorFetch<RawProduct>(`/products/${encodeURIComponent(code)}`, {
    method: "GET",
  });
  if (!res.ok) return { ok: false, status: res.status, error: res.error, product: null };
  return { ok: true, status: 200, product: normaliseProduct(res.data ?? {}, currency) };
}

export async function viatorStatus() {
  const configured = viatorConfigured();
  const environment = viatorEnvironment();
  if (!configured) {
    return {
      configured: false,
      environment,
      reachable: false,
      message: "Awaiting Viator API key (VIATOR_API_KEY).",
    };
  }
  const res = await viatorFetch<unknown>("/products/tags", { method: "GET" });
  return {
    configured: true,
    environment,
    reachable: res.ok,
    message: res.ok ? "Viator connector live." : (res.error ?? "Viator unreachable."),
  };
}
