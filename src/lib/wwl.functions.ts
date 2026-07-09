import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// -------- Auth helpers (server-side) --------
// Every partner-cost endpoint below is gated by requireSupabaseAuth. Wallet
// endpoints additionally enforce that the `clientEmail` in the request
// matches the caller's own verified email (or the caller is an admin /
// super_admin). This prevents cross-account wallet access reported by the
// security scanner (server_fns_no_auth).
type AuthCtx = { userId: string; claims: { email?: string | null } & Record<string, unknown>; supabase: {
  rpc: (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;
} };

async function isAdmin(ctx: AuthCtx): Promise<boolean> {
  const admin = await ctx.supabase.rpc("has_role", { _user_id: ctx.userId, _role: "admin" });
  if (admin.data === true) return true;
  const su = await ctx.supabase.rpc("has_role", { _user_id: ctx.userId, _role: "super_admin" });
  return su.data === true;
}

async function assertWalletOwner(ctx: AuthCtx, clientEmail: string): Promise<void> {
  const callerEmail = (ctx.claims.email ?? "").toLowerCase();
  if (callerEmail && callerEmail === clientEmail.toLowerCase()) return;
  if (await isAdmin(ctx)) return;
  throw new Error("Forbidden: wallet does not belong to the signed-in user");
}

const BASE = "https://worldwayluxe.com/api/public/partner";

const ENDPOINTS = {
  flights: "/flights/search",
  hotels: "/hotels/search",
  activities: "/activities/search",
  transfers: "/transfers/search",
  tripBuilder: "/trip-builder/build",
  buses: "/buses/search",
  privateJets: "/private-jets/quote",
  concierge: "/concierge/chat",
  walletBalance: "/wallet/balance",
  walletTransactions: "/wallet/transactions",
  topupRazorpay: "/wallet/topup/razorpay/create",
  topupPaypal: "/wallet/topup/paypal/create",
  topupVerify: "/wallet/topup/verify",
} as const;

type EndpointKey = keyof typeof ENDPOINTS;

// -------- Manifest discovery (cached in-process) --------
type ManifestEndpoint = {
  vertical?: string;
  product?: string;
  capability?: string;
  path: string;
  methods?: string[];
};
type Manifest = { version?: string; endpoints: ManifestEndpoint[] };

const MANIFEST_TTL_MS = 24 * 60 * 60 * 1000; // daily
let manifestCache: { at: number; version?: string; map: Partial<Record<EndpointKey, string>>; raw: Manifest } | null = null;

// Map manifest entries (by product+capability or vertical) to our endpoint keys.
const MANIFEST_MATCHERS: Record<EndpointKey, (e: ManifestEndpoint) => boolean> = {
  flights: (e) => (e.product ?? e.vertical) === "flights" && (e.capability ?? "search") === "search",
  hotels: (e) => (e.product ?? e.vertical) === "hotels" && (e.capability ?? "search") === "search",
  activities: (e) => (e.product ?? e.vertical) === "activities" && (e.capability ?? "search") === "search",
  transfers: (e) => (e.product ?? e.vertical) === "transfers" && (e.capability ?? "search") === "search",
  buses: (e) => (e.product ?? e.vertical) === "buses" && (e.capability ?? "search") === "search",
  privateJets: (e) => (e.product ?? e.vertical) === "private-jets" && (e.capability ?? "quote") === "quote",
  tripBuilder: (e) => (e.product ?? e.vertical) === "trip-builder",
  concierge: (e) => (e.product ?? e.vertical) === "concierge",
  walletBalance: (e) => e.product === "wallet" && e.capability === "balance",
  walletTransactions: (e) => e.product === "wallet" && e.capability === "transactions",
  topupRazorpay: (e) => e.product === "wallet" && e.capability === "topup.razorpay.create",
  topupPaypal: (e) => e.product === "wallet" && e.capability === "topup.paypal.create",
  topupVerify: (e) => e.product === "wallet" && e.capability === "topup.verify",
};

function manifestPathFor(key: EndpointKey): string | null {
  return manifestCache?.map[key] ?? null;
}

async function fetchManifest(): Promise<Manifest | null> {
  const headers = partnerHeaders();
  if (!headers) return null;
  try {
    const res = await fetch(`${BASE}/manifest`, { method: "GET", headers });
    if (!res.ok) {
      console.error(`Manifest fetch failed: ${res.status}`);
      return null;
    }
    const json = (await res.json()) as Manifest;
    if (!json || !Array.isArray(json.endpoints)) return null;
    const map: Partial<Record<EndpointKey, string>> = {};
    for (const k of Object.keys(MANIFEST_MATCHERS) as EndpointKey[]) {
      const hit = json.endpoints.find((e) => MANIFEST_MATCHERS[k](e));
      if (hit?.path) map[k] = hit.path;
    }
    const prev = manifestCache?.version;
    if (prev && json.version && prev !== json.version) {
      console.log(`[wwl-manifest] version changed ${prev} -> ${json.version}`);
    } else if (!prev) {
      console.log(`[wwl-manifest] loaded version=${json.version ?? "unknown"} endpoints=${json.endpoints.length}`);
    }
    manifestCache = { at: Date.now(), version: json.version, map, raw: json };
    return json;
  } catch (err) {
    console.error("Manifest fetch error", err);
    return null;
  }
}

async function ensureManifest(): Promise<void> {
  if (manifestCache && Date.now() - manifestCache.at < MANIFEST_TTL_MS) return;
  await fetchManifest();
}

export const refreshPartnerManifest = createServerFn({ method: "POST" }).handler(async () => {
  const m = await fetchManifest();
  return {
    ok: !!m,
    version: m?.version ?? null,
    endpoints: m?.endpoints?.length ?? 0,
  };
});

export const getPartnerManifest = createServerFn({ method: "GET" }).handler(async () => {
  await ensureManifest();
  return {
    version: manifestCache?.version ?? null,
    fetchedAt: manifestCache?.at ?? null,
    endpoints: manifestCache?.raw.endpoints ?? [],
  };
});

type Json = null | string | number | boolean | Json[] | { [k: string]: Json };
export type PartnerResult = {
  ok: boolean;
  status: number;
  error?: string;
  data?: Json;
};

function partnerHeaders(): Record<string, string> | null {
  const apiKey = process.env.WORLDWAY_PARTNER_API_KEY ?? process.env.WWL_PARTNER_API_KEY;
  if (!apiKey) return null;
  const env = process.env.WORLDWAY_PARTNER_ENV ?? "production";
  return {
    "Content-Type": "application/json",
    Accept: "application/json",
    "X-Api-Key": apiKey,
    "X-Api-Environment": env,
    // Kept for backward compatibility with existing partner deployments.
    Authorization: `Bearer ${apiKey}`,
  };
}

async function callPartner(key: EndpointKey, payload: unknown): Promise<PartnerResult> {
  const headers = partnerHeaders();
  if (!headers) {
    console.error("Missing partner API key configuration");
    return { ok: false, status: 500, error: "Service temporarily unavailable" };
  }
  const path = manifestPathFor(key) ?? ENDPOINTS[key];
  try {
    // Warm/refresh manifest in the background so future calls pick up new paths.
    void ensureManifest();
    const res = await fetch(`${BASE}${path}`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload ?? {}),
    });
    const text = await res.text();
    let data: Json = null;
    try {
      data = text ? (JSON.parse(text) as Json) : null;
    } catch {
      data = { raw: text };
    }
    if (!res.ok) {
      const msg = (data && typeof data === "object" && !Array.isArray(data) && typeof (data as Record<string, Json>).message === "string")
        ? String((data as Record<string, Json>).message)
        : `Request failed (${res.status})`;
      return { ok: false, status: res.status, error: msg, data };
    }
    return { ok: true, status: res.status, data };
  } catch (err) {
    return { ok: false, status: 0, error: err instanceof Error ? err.message : "Network error" };
  }
}

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date");
const shortStr = (max = 120) => z.string().trim().min(1).max(max);

const flightsSchema = z.object({
  origin: shortStr(10),
  destination: shortStr(10),
  depart_date: isoDate,
  return_date: isoDate.optional(),
  passengers: z.number().int().min(1).max(9).optional(),
  cabin: z.enum(["economy", "premium_economy", "business", "first"]).optional(),
}).strict();

const hotelsSchema = z.object({
  destination: shortStr(120),
  check_in: isoDate,
  check_out: isoDate,
  guests: z.number().int().min(1).max(20).optional(),
  rooms: z.number().int().min(1).max(10).optional(),
}).strict();

const activitiesSchema = z.object({
  destination: shortStr(120),
  date: isoDate.optional(),
  travelers: z.number().int().min(1).max(30).optional(),
  category: shortStr(60).optional(),
}).strict();

const transfersSchema = z.object({
  pickup: shortStr(200),
  dropoff: shortStr(200),
  date: isoDate,
  time: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  passengers: z.number().int().min(1).max(50).optional(),
  vehicle: shortStr(60).optional(),
}).strict();

const busesSchema = z.object({
  origin: shortStr(120),
  destination: shortStr(120),
  date: isoDate,
  passengers: z.number().int().min(1).max(50).optional(),
}).strict();

const privateJetsSchema = z.object({
  origin: shortStr(20),
  destination: shortStr(20),
  depart_date: isoDate,
  return_date: isoDate.optional(),
  passengers: z.number().int().min(1).max(20),
  aircraft: shortStr(60).optional(),
}).strict();

const tripBuilderSchema = z.object({
  destination: shortStr(200),
  start_date: isoDate,
  end_date: isoDate,
  travelers: z.number().int().min(1).max(30),
  budget: z.number().nonnegative().max(1_000_000_000).optional(),
  interests: z.array(shortStr(60)).max(20).optional(),
  notes: z.string().max(2000).optional(),
}).strict();

const conciergeSchema = z.object({
  message: z.string().trim().min(1).max(4000),
  session_id: z.string().max(120).optional(),
  context: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
}).strict();

export const searchFlights = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => flightsSchema.parse(d))
  .handler(({ data }) => callPartner("flights", data));

// -------- Partner Lookups (autocomplete) --------
// Proxied through the server so the partner API key never reaches the browser.
const lookupSchema = z.object({
  kind: z.enum(["airports", "cities", "locations"]),
  query: z.string().trim().min(1).max(120),
  limit: z.number().int().min(1).max(25).optional(),
}).strict();

export type PartnerLookupRow = {
  type?: "airport" | "city";
  iata?: string;
  icao?: string;
  airport_name?: string;
  city?: string;
  country?: string;
  country_code?: string;
  latitude?: number;
  longitude?: number;
};

export type PartnerLookupResult = {
  ok: boolean;
  status: number;
  error?: string;
  reason?: string;
  count?: number;
  results?: PartnerLookupRow[];
};

export const lookupPartner = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => lookupSchema.parse(d))
  .handler(async ({ data }): Promise<PartnerLookupResult> => {
    const headers = partnerHeaders();
    if (!headers) return { ok: false, status: 500, error: "Service temporarily unavailable" };
    const body = JSON.stringify({ query: data.query, limit: data.limit ?? 10 });
    try {
      const res = await fetch(`${BASE}/lookups/${data.kind}`, { method: "POST", headers, body });
      const text = await res.text();
      let json: unknown = null;
      try { json = text ? JSON.parse(text) : null; } catch { /* ignore */ }
      const rec = (json && typeof json === "object") ? (json as Record<string, unknown>) : {};
      if (!res.ok) {
        return {
          ok: false,
          status: res.status,
          error: typeof rec.error === "string" ? rec.error : `Lookup failed (${res.status})`,
          reason: typeof rec.reason === "string" ? rec.reason : undefined,
        };
      }
      const rawRows = Array.isArray(rec.results) ? (rec.results as unknown[]) : [];
      const results: PartnerLookupRow[] = rawRows.map((r) => {
        const o = (r && typeof r === "object") ? (r as Record<string, unknown>) : {};
        return {
          type: o.type === "airport" || o.type === "city" ? o.type : undefined,
          iata: typeof o.iata === "string" ? o.iata : undefined,
          icao: typeof o.icao === "string" ? o.icao : undefined,
          airport_name: typeof o.airport_name === "string" ? o.airport_name : undefined,
          city: typeof o.city === "string" ? o.city : undefined,
          country: typeof o.country === "string" ? o.country : undefined,
          country_code: typeof o.country_code === "string" ? o.country_code : undefined,
          latitude: typeof o.latitude === "number" ? o.latitude : undefined,
          longitude: typeof o.longitude === "number" ? o.longitude : undefined,
        };
      });
      return {
        ok: true,
        status: res.status,
        count: typeof rec.count === "number" ? rec.count : undefined,
        results,
      };
    } catch (err) {
      return { ok: false, status: 0, error: err instanceof Error ? err.message : "Network error" };
    }
  });

/**
 * Certified hotel-payload compatibility layer.
 *
 * The Worldway app UI (and our Zod input schema) uses snake_case + integer
 * `guests` / `rooms`. The upstream partner API at worldwayluxe.com expects:
 *   - `checkIn` / `checkOut` (camelCase ISO dates)
 *   - `rooms` as an array of `{ adults }` objects (one entry per room)
 *
 * Do NOT change the UI contract or the input Zod schema. If the upstream
 * contract changes, update ONLY the mapping below and the regression tests
 * in `src/lib/__tests__/hotels-adapter.test.ts`.
 */
export function toPartnerHotelPayload(data: {
  destination: string;
  check_in: string;
  check_out: string;
  guests?: number;
  rooms?: number;
}) {
  const rooms = Math.max(1, data.rooms ?? 1);
  const guests = Math.max(1, data.guests ?? 2);
  const adultsPerRoom = Math.max(1, Math.floor(guests / rooms));
  return {
    destination: data.destination,
    checkIn: data.check_in,
    checkOut: data.check_out,
    rooms: Array.from({ length: rooms }, () => ({ adults: adultsPerRoom })),
  };
}

export const searchHotels = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => hotelsSchema.parse(d))
  .handler(({ data }) => callPartner("hotels", toPartnerHotelPayload(data)));

export const searchActivities = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => activitiesSchema.parse(d))
  .handler(({ data }) => callPartner("activities", data));

export const searchTransfers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => transfersSchema.parse(d))
  .handler(({ data }) => callPartner("transfers", data));

export const buildTrip = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => tripBuilderSchema.parse(d))
  .handler(({ data }) => callPartner("tripBuilder", data));

export const searchBuses = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => busesSchema.parse(d))
  .handler(({ data }) => callPartner("buses", data));

export const quotePrivateJet = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => privateJetsSchema.parse(d))
  .handler(({ data }) => callPartner("privateJets", data));

export const conciergeChat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => conciergeSchema.parse(d))
  .handler(({ data }) => callPartner("concierge", data));

// -------- Wallet (proxied to worldwayluxe.com partner API) --------
// Cap: INR 200 crore (2,000,000,000) with per-currency equivalents.
export const WALLET_LIMITS: Record<string, number> = {
  INR: 2_000_000_000,
  USD: 24_000_000,
  EUR: 22_000_000,
  GBP: 19_000_000,
  AED: 88_000_000,
  SGD: 32_000_000,
  AUD: 36_000_000,
};
export const WALLET_CURRENCIES = Object.keys(WALLET_LIMITS);

const topupSchema = z
  .object({
    amount: z.number().positive().finite(),
    currency: z.enum(WALLET_CURRENCIES as [string, ...string[]]),
    method: z.enum(["razorpay", "paypal"]),
    clientEmail: z.string().email().max(255),
    clientName: z.string().trim().min(1).max(120),
  })
  .refine((v) => v.amount <= (WALLET_LIMITS[v.currency] ?? 0), {
    message: "Amount exceeds wallet limit",
    path: ["amount"],
  });

const clientIdSchema = z.object({ clientEmail: z.string().email().max(255) });

export const walletBalance = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => clientIdSchema.parse(d))
  .handler(async ({ data, context }) => {
    await assertWalletOwner(context as unknown as AuthCtx, data.clientEmail);
    return callPartner("walletBalance", data);
  });

export const walletTransactions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => clientIdSchema.extend({ limit: z.number().int().min(1).max(100).optional() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertWalletOwner(context as unknown as AuthCtx, data.clientEmail);
    return callPartner("walletTransactions", data);
  });

export const createTopup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => topupSchema.parse(d))
  .handler(async ({ data, context }) => {
    await assertWalletOwner(context as unknown as AuthCtx, data.clientEmail);
    const key = data.method === "razorpay" ? "topupRazorpay" : "topupPaypal";
    return callPartner(key, data);
  });

export const verifyTopup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      method: z.enum(["razorpay", "paypal"]),
      reference: z.string().min(1).max(200),
      clientEmail: z.string().email().max(255),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertWalletOwner(context as unknown as AuthCtx, data.clientEmail);
    return callPartner("topupVerify", data);
  });

// -------------------------------------------------------------------------
// Product registry (config-driven).
// Live products above are unchanged. Dormant products below share the same
// partner client, auth, headers, and error handling, but their upstream
// endpoints have NOT been confirmed by the provider yet — they respond 501
// until an endpoint is registered. Do NOT hardcode a guessed path here.
// -------------------------------------------------------------------------

export type ProductStatus = "live" | "dormant";
export type ProductDef = {
  key: string;
  label: string;
  category: "travel" | "aviation" | "ground" | "planning" | "concierge" | "wallet";
  status: ProductStatus;
  route?: string; // in-app route when a UI exists
  endpoint?: string; // partner endpoint path (verified live products only)
  note?: string;
};

export const PRODUCT_REGISTRY: ReadonlyArray<ProductDef> = [
  // ---- Verified live (mapped to existing server functions) ----
  { key: "flights", label: "Flights", category: "travel", status: "live", route: "/flights", endpoint: ENDPOINTS.flights },
  { key: "hotels", label: "Hotels", category: "travel", status: "live", route: "/hotels", endpoint: ENDPOINTS.hotels },
  { key: "activities", label: "Activities & Experiences", category: "travel", status: "live", route: "/activities", endpoint: ENDPOINTS.activities },
  { key: "transfers", label: "Airport & City Transfers", category: "ground", status: "live", route: "/transfers", endpoint: ENDPOINTS.transfers },
  { key: "buses", label: "Buses", category: "ground", status: "live", route: "/buses", endpoint: ENDPOINTS.buses },
  { key: "privateJets", label: "Private Jets", category: "aviation", status: "live", route: "/private-jets", endpoint: ENDPOINTS.privateJets },
  { key: "tripBuilder", label: "Trip Builder", category: "planning", status: "live", route: "/trip-builder", endpoint: ENDPOINTS.tripBuilder },
  { key: "concierge", label: "AI Concierge", category: "concierge", status: "live", route: "/concierge", endpoint: ENDPOINTS.concierge },
  // ---- Dormant — awaiting official partner endpoint confirmation ----
  // TODO(partner): confirm endpoint path & payload schema before flipping to "live".
  { key: "cruises", label: "Cruises", category: "travel", status: "dormant", note: "Awaiting /cruises/search confirmation" },
  { key: "rail", label: "Rail", category: "ground", status: "dormant", note: "Awaiting /rail/search confirmation" },
  { key: "carRental", label: "Car Rental", category: "ground", status: "dormant", note: "Awaiting /car-rental/search confirmation" },
  { key: "villas", label: "Luxury Villas", category: "travel", status: "dormant", note: "Awaiting /villas/search confirmation" },
  { key: "yachts", label: "Yacht Charters", category: "aviation", status: "dormant", note: "Awaiting /yachts/quote confirmation" },
  { key: "visa", label: "Visa Assistance", category: "planning", status: "dormant", note: "Awaiting /visa/apply confirmation" },
  { key: "insurance", label: "Travel Insurance", category: "planning", status: "dormant", note: "Awaiting /insurance/quote confirmation" },
];

/**
 * Dormant server function factory.
 * Reuses PartnerResult contract so UI code treats these identically to live
 * products. Returns 501 until the upstream endpoint is confirmed by the
 * provider and wired into ENDPOINTS.
 */
function makeDormantFn(productKey: string) {
  return createServerFn({ method: "POST" })
    .inputValidator((d: unknown) => (d ?? {}) as Record<string, unknown>)
    .handler(async (): Promise<PartnerResult> => ({
      ok: false,
      status: 501,
      error: `Product "${productKey}" is coming soon — awaiting official partner API confirmation.`,
    }));
}

export const searchCruises = makeDormantFn("cruises");
export const searchRail = makeDormantFn("rail");
export const searchCarRental = makeDormantFn("carRental");
export const searchVillas = makeDormantFn("villas");
export const quoteYacht = makeDormantFn("yachts");
export const applyVisa = makeDormantFn("visa");
export const quoteInsurance = makeDormantFn("insurance");

/**
 * Registry integrity check. Throws if the registry drifts (duplicate keys,
 * live product missing an endpoint, dormant product with a bound endpoint,
 * live product route not starting with "/"). Safe to call at boot.
 */
export function validateProductRegistry(): {
  total: number;
  live: number;
  dormant: number;
} {
  const keys = new Set<string>();
  for (const p of PRODUCT_REGISTRY) {
    if (keys.has(p.key)) throw new Error(`Duplicate product key: ${p.key}`);
    keys.add(p.key);
    if (p.status === "live") {
      if (!p.endpoint) throw new Error(`Live product "${p.key}" is missing endpoint`);
      if (!p.route || !p.route.startsWith("/")) throw new Error(`Live product "${p.key}" has invalid route`);
    } else {
      if (p.endpoint) throw new Error(`Dormant product "${p.key}" must not declare an endpoint`);
    }
  }
  return {
    total: PRODUCT_REGISTRY.length,
    live: PRODUCT_REGISTRY.filter((p) => p.status === "live").length,
    dormant: PRODUCT_REGISTRY.filter((p) => p.status === "dormant").length,
  };
}