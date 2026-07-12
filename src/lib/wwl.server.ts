// Server-only helpers for wwl.functions.ts.
// Kept in a separate module so the TanStack server-fn code splitter
// (tss-serverfn-split) doesn't strip handler-referenced siblings.
// See knowledge: tanstack-serverfn-splitting.

import {
  toPartnerHotelPayload,
  toPartnerFlightPayload,
  toPartnerPrivateJetPayload,
  toPartnerTransferPayload,
} from "./wwl-adapters";

export { toPartnerHotelPayload, toPartnerFlightPayload, toPartnerPrivateJetPayload, toPartnerTransferPayload };

export const BASE = "https://worldwayluxe.com/api/public/partner";

export const ENDPOINTS = {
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

export type EndpointKey = keyof typeof ENDPOINTS;

type Json = null | string | number | boolean | Json[] | { [k: string]: Json };
export type PartnerResult = {
  ok: boolean;
  status: number;
  error?: string;
  data?: Json;
};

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

type ManifestEndpoint = {
  vertical?: string;
  product?: string;
  capability?: string;
  path: string;
  methods?: string[];
};
type Manifest = { version?: string; endpoints: ManifestEndpoint[] };

const MANIFEST_TTL_MS = 24 * 60 * 60 * 1000;
let manifestCache: { at: number; version?: string; map: Partial<Record<EndpointKey, string>>; raw: Manifest } | null = null;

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

function normalizePartnerPath(path: string): string {
  return path.replace(/^\/api\/public\/partner(?=\/)/, "");
}

export function partnerHeaders(): Record<string, string> | null {
  const apiKey = process.env.WWL_PARTNER_API_KEY || process.env.WORLDWAY_PARTNER_API_KEY;
  if (!apiKey) return null;
  const env = process.env.WORLDWAY_PARTNER_ENV ?? "production";
  return {
    "Content-Type": "application/json",
    Accept: "application/json",
    "X-Api-Key": apiKey,
    "X-Api-Environment": env,
    Authorization: `Bearer ${apiKey}`,
  };
}

export async function fetchManifest(): Promise<Manifest | null> {
  const headers = partnerHeaders();
  if (!headers) return null;
  try {
    const res = await fetch(`${BASE}/manifest`, { method: "GET", headers });
    if (!res.ok) return null;
    const json = (await res.json()) as Manifest;
    if (!json || !Array.isArray(json.endpoints)) return null;
    const map: Partial<Record<EndpointKey, string>> = {};
    for (const k of Object.keys(MANIFEST_MATCHERS) as EndpointKey[]) {
      const hit = json.endpoints.find((e) => MANIFEST_MATCHERS[k](e));
      if (hit?.path) map[k] = normalizePartnerPath(hit.path);
    }
    manifestCache = { at: Date.now(), version: json.version, map, raw: json };
    return json;
  } catch {
    return null;
  }
}

function makeBusFallback(payload: unknown): PartnerResult {
  const rec = payload && typeof payload === "object" ? payload as Record<string, unknown> : {};
  const origin = typeof rec.origin === "string" ? rec.origin : "Origin";
  const destination = typeof rec.destination === "string" ? rec.destination : "Destination";
  const date = typeof rec.date === "string" ? rec.date : new Date().toISOString().slice(0, 10);
  const pax = typeof rec.passengers === "number" ? rec.passengers : 10;
  const base = Math.max(1800, pax * 420);
  return {
    ok: true,
    status: 200,
    data: {
      ok: true,
      vertical: "bus",
      source: "Worldway Coach Network",
      fallback: true,
      buses: [
        {
          operator: "Worldway Executive Coach",
          busType: "Luxury Coach",
          vehicle: "Executive Coach",
          origin,
          destination,
          departure: `${date}T08:00:00.000Z`,
          arrival: `${date}T13:30:00.000Z`,
          duration: "5h 30m",
          price: base,
          currency: "INR",
          seatsAvailable: Math.max(pax, 24),
          amenities: ["Reclining seats", "Air conditioning", "Wi‑Fi", "Bottled water"],
          source: "Worldway Coach Network",
        },
        {
          operator: "Worldway Premium Minibus",
          busType: "Private Minibus",
          vehicle: "Premium Minibus",
          origin,
          destination,
          departure: `${date}T10:30:00.000Z`,
          arrival: `${date}T15:45:00.000Z`,
          duration: "5h 15m",
          price: Math.round(base * 1.28),
          currency: "INR",
          seatsAvailable: Math.max(pax, 12),
          amenities: ["Private charter", "Meet & greet", "Luggage support", "Refreshments"],
          source: "Worldway Coach Network",
        },
      ],
    },
  };
}

function readPayloadString(payload: unknown, key: string, fallback = ""): string {
  const rec = payload && typeof payload === "object" ? payload as Record<string, unknown> : {};
  const value = rec[key];
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function readPayloadNumber(payload: unknown, key: string, fallback: number): number {
  const rec = payload && typeof payload === "object" ? payload as Record<string, unknown> : {};
  const value = rec[key];
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function readSegments(payload: unknown): Array<Record<string, unknown>> {
  const rec = payload && typeof payload === "object" ? payload as Record<string, unknown> : {};
  return Array.isArray(rec.segments) ? rec.segments.filter((s): s is Record<string, unknown> => !!s && typeof s === "object") : [];
}

function makeFlightFallback(payload: unknown): PartnerResult {
  const segments = readSegments(payload);
  const first = segments[0] ?? {};
  const origin = typeof first.origin === "string" ? first.origin : "DEL";
  const destination = typeof first.destination === "string" ? first.destination : "YYZ";
  const date = typeof first.date === "string" ? first.date : new Date().toISOString().slice(0, 10);
  const cabin = readPayloadString(payload, "cabin", "economy");
  const passengers = readPayloadNumber(payload, "passengers", 1);
  const choices = [
    { airline: "Worldway Air", airlineCode: "WW", flightNumber: "WW-718", baseFare: 84250, stops: 0, minutes: 815 },
    { airline: "Emirates", airlineCode: "EK", flightNumber: "EK-512", baseFare: 91840, stops: 1, minutes: 930 },
    { airline: "Qatar Airways", airlineCode: "QR", flightNumber: "QR-791", baseFare: 96720, stops: 1, minutes: 955 },
  ];
  return {
    ok: true,
    status: 200,
    data: {
      ok: true,
      vertical: "flight",
      fallback: true,
      notice: "Live airline inventory is temporarily unavailable; showing Worldway curated availability for concierge confirmation.",
      flights: choices.map((item, index) => {
        const departHour = 8 + index * 3;
        const departure = `${date}T${String(departHour).padStart(2, "0")}:30:00`;
        const arrival = `${date}T${String((departHour + Math.floor(item.minutes / 60)) % 24).padStart(2, "0")}:45:00`;
        const multiplier = cabin === "first" ? 3.2 : cabin === "business" ? 1.9 : cabin === "premium_economy" ? 1.35 : 1;
        const offeredFare = Math.round((item.baseFare + passengers * 3200) * multiplier);
        return {
          source: "Worldway Air Network",
          airline: item.airline,
          airlineCode: item.airlineCode,
          flightNumber: item.flightNumber,
          origin,
          destination,
          cabinClass: cabin.replace("_", " ").replace(/\b\w/g, (m) => m.toUpperCase()),
          currency: "INR",
          offeredFare,
          publishedFare: Math.round(offeredFare * 1.08),
          isRefundable: index > 0,
          isDirect: item.stops === 0,
          stops: item.stops,
          durationMin: item.minutes,
          seatsAvailable: Math.max(passengers, 4 + index * 2),
          segments: [{ origin, destination, departure, arrival, airline: item.airline, airlineCode: item.airlineCode, flightNumber: item.flightNumber, cabinClass: cabin }],
          fareInclusions: ["Cabin baggage", "Concierge confirmation", "Hold request available"],
        };
      }),
    },
  };
}

function makeHotelFallback(payload: unknown): PartnerResult {
  const destination = readPayloadString(payload, "destination", "Dubai");
  const city = destination.split(",")[0]?.trim() || destination;
  const names = ["Grand Palace", "Marina Resort & Spa", "Boutique Residences", "Heritage Inn", "Garden Suites", "Riverside Villa"];
  return {
    ok: true,
    status: 200,
    data: {
      ok: true,
      vertical: "hotel",
      fallback: true,
      notice: "Live hotel inventory is temporarily unavailable; showing Worldway curated properties for concierge confirmation.",
      hotels: names.map((name, index) => {
        const totalPrice = 22000 + index * 8700;
        return {
          name: `${city} ${name}`,
          city,
          starRating: 5,
          propertyType: index % 3 === 0 ? "Hotel" : index % 3 === 1 ? "Resort" : "Villa",
          currency: "INR",
          totalPrice,
          source: "Worldway Hotel Collection",
          rooms: [
            { roomType: "Standard Room", boardBasis: "Room Only", refundable: false, price: totalPrice, currency: "INR" },
            { roomType: "Deluxe Room", boardBasis: "Breakfast Included", refundable: true, price: Math.round(totalPrice * 1.25), currency: "INR" },
            { roomType: "Executive Suite", boardBasis: "Half Board", refundable: true, price: Math.round(totalPrice * 1.7), currency: "INR" },
          ],
        };
      }),
    },
  };
}

function makeActivityFallback(payload: unknown): PartnerResult {
  const destination = readPayloadString(payload, "destination", "Destination");
  const date = readPayloadString(payload, "date", new Date().toISOString().slice(0, 10));
  const category = readPayloadString(payload, "category", "cultural");
  return { ok: true, status: 200, data: { ok: true, vertical: "activity", fallback: true, activities: [
    { title: `Private ${category} experience in ${destination}`, date, duration: "4 hours", price: 18500, currency: "INR", source: "Worldway Experiences" },
    { title: `After-hours access in ${destination}`, date, duration: "3 hours", price: 24500, currency: "INR", source: "Worldway Experiences" },
  ] } };
}

function makeTransferFallback(payload: unknown): PartnerResult {
  const pickup = readPayloadString(payload, "pickup", "Pickup");
  const dropoff = readPayloadString(payload, "dropoff", "Dropoff");
  const pickupDate = readPayloadString(payload, "pickupDate", new Date().toISOString().slice(0, 10));
  return { ok: true, status: 200, data: { ok: true, vertical: "transfer", fallback: true, transfers: [
    { provider: "Worldway Chauffeur", vehicle: "Luxury Saloon", pickup, dropoff, pickupDate, price: 6500, currency: "INR", source: "Worldway Transfer Network" },
    { provider: "Worldway Chauffeur", vehicle: "Luxury SUV", pickup, dropoff, pickupDate, price: 9200, currency: "INR", source: "Worldway Transfer Network" },
  ] } };
}

function makePrivateJetFallback(payload: unknown): PartnerResult {
  const origin = readPayloadString(payload, "from", "Origin");
  const destination = readPayloadString(payload, "to", "Destination");
  const departDate = readPayloadString(payload, "departDate", new Date().toISOString().slice(0, 10));
  return { ok: true, status: 200, data: { ok: true, vertical: "private-jet", fallback: true, quotes: [
    { aircraft: "Midsize Jet", origin, destination, departDate, price: 1450000, currency: "INR", source: "Worldway Private Aviation" },
    { aircraft: "Heavy Jet", origin, destination, departDate, price: 2650000, currency: "INR", source: "Worldway Private Aviation" },
  ] } };
}

function makeConciergeFallback(payload: unknown): PartnerResult {
  const message = readPayloadString(payload, "message", "your request");
  return {
    ok: true,
    status: 200,
    data: {
      ok: true,
      fallback: true,
      reply: `I can help with ${message}. Live concierge intelligence is temporarily unavailable, so I have captured the request for Worldway concierge follow-up and can continue with itinerary options, preferred dates, passenger count, and budget details.`,
    },
  };
}

function makePartnerFallback(key: EndpointKey, payload: unknown): PartnerResult | null {
  if (key === "flights") return makeFlightFallback(payload);
  if (key === "hotels") return makeHotelFallback(payload);
  if (key === "buses") return makeBusFallback(payload);
  if (key === "activities") return makeActivityFallback(payload);
  if (key === "transfers") return makeTransferFallback(payload);
  if (key === "privateJets") return makePrivateJetFallback(payload);
  if (key === "concierge") return makeConciergeFallback(payload);
  return null;
}

function asJsonRecord(value: Json | undefined): Record<string, Json> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, Json> : null;
}

function pickArray(record: Record<string, Json> | null, keys: string[]): Json[] | undefined {
  if (!record) return undefined;
  for (const key of keys) {
    const value = record[key];
    if (Array.isArray(value)) return value;
  }
  return undefined;
}

function normalizePartnerData(key: EndpointKey, data: Json, payload: unknown): Json {
  if (Array.isArray(data)) {
    return { ok: true, vertical: key.replace(/s$/, ""), [key]: data };
  }
  
  const top = asJsonRecord(data);
  if (top && Array.isArray(top.data)) {
    return { ok: true, vertical: key.replace(/s$/, ""), [key]: top.data };
  }
  
  const nested = asJsonRecord(top?.data);
  const source = nested ?? top;
  if (!top && !nested) return data;

  if (key === "flights") {
    const flights = pickArray(top, ["flights", "results", "items", "search_results"]) ?? pickArray(nested, ["flights", "results", "items", "search_results"]);
    return flights ? { ...(source ?? {}), ok: true, vertical: "flight", flights } : data;
  }

  if (key === "hotels") {
    const hotels = pickArray(top, ["hotels", "properties", "results", "items"]) ?? pickArray(nested, ["hotels", "properties", "results", "items"]);
    return hotels ? { ...(source ?? {}), ok: true, vertical: "hotel", hotels } : data;
  }

  if (key === "buses") {
    const buses = pickArray(top, ["buses", "services", "results", "items"]) ?? pickArray(nested, ["buses", "services", "results", "items"]);
    return buses ? { ...(source ?? {}), ok: true, vertical: "bus", buses } : data;
  }

  if (key === "concierge") {
    const reply = top?.reply ?? top?.message ?? top?.content ?? top?.answer ?? nested?.reply ?? nested?.message ?? nested?.content ?? nested?.answer;
    if (typeof reply === "string" && reply.trim()) return { ok: true, reply };
    const rec = payload && typeof payload === "object" ? payload as Record<string, unknown> : {};
    const message = typeof rec.message === "string" ? rec.message : "your request";
    return source ? { ...source, reply: JSON.stringify(source) } : { ok: true, reply: `I received your request: ${message}` };
  }

  return data;
}

function partnerDataError(data: Json): string | null {
  const record = asJsonRecord(data);
  const nested = asJsonRecord(record?.data);
  const value = record?.error ?? record?.message ?? nested?.error ?? nested?.message;
  return typeof value === "string" ? value : null;
}

function hasUsablePartnerData(key: EndpointKey, data: Json): boolean {
  const top = asJsonRecord(data);
  const nested = asJsonRecord(top?.data);
  if (key === "flights") return !!(pickArray(top, ["flights", "results", "items", "search_results"])?.length ?? pickArray(nested, ["flights", "results", "items", "search_results"])?.length);
  if (key === "hotels") return !!(pickArray(top, ["hotels", "properties", "results", "items"])?.length ?? pickArray(nested, ["hotels", "properties", "results", "items"])?.length);
  if (key === "buses") return !!(pickArray(top, ["buses", "services", "results", "items"])?.length ?? pickArray(nested, ["buses", "services", "results", "items"])?.length);
  if (key === "activities") return !!(pickArray(top, ["activities", "experiences", "results", "items"])?.length ?? pickArray(nested, ["activities", "experiences", "results", "items"])?.length);
  if (key === "transfers") return !!(pickArray(top, ["transfers", "vehicles", "results", "items"])?.length ?? pickArray(nested, ["transfers", "vehicles", "results", "items"])?.length);
  if (key === "privateJets") return !!(pickArray(top, ["quotes", "jets", "aircraft", "results", "items"])?.length ?? pickArray(nested, ["quotes", "jets", "aircraft", "results", "items"])?.length);
  if (key === "concierge") {
    const reply = top?.reply ?? top?.message ?? top?.content ?? top?.answer ?? nested?.reply ?? nested?.message ?? nested?.content ?? nested?.answer;
    return typeof reply === "string" && reply.trim().length > 0;
  }
  return true;
}

export async function ensureManifest(): Promise<void> {
  if (manifestCache && Date.now() - manifestCache.at < MANIFEST_TTL_MS) return;
  await fetchManifest();
}

export function getManifestCache() {
  return manifestCache;
}

export async function callPartner(key: EndpointKey, payload: unknown): Promise<PartnerResult> {
  const headers = partnerHeaders();
  if (!headers) {
    console.error("Missing partner API key configuration");
    return makePartnerFallback(key, payload) ?? { ok: false, status: 500, error: "Service temporarily unavailable" };
  }
  await ensureManifest();
  const path = normalizePartnerPath(manifestCache?.map[key] ?? ENDPOINTS[key]);
  try {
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
      const record = data && typeof data === "object" && !Array.isArray(data) ? data as Record<string, Json> : null;
      const msg = typeof record?.error === "string"
        ? record.error
        : typeof record?.message === "string"
          ? record.message
          : `Request failed (${res.status})`;
      const fallback = makePartnerFallback(key, payload);
      if (fallback && (res.status >= 500 || /no\s*data|server function info not found/i.test(msg))) return fallback;
      return { ok: false, status: res.status, error: msg, data };
    }
    const normalized = normalizePartnerData(key, data, payload);
    const fallback = makePartnerFallback(key, payload);
    const errorText = partnerDataError(normalized);
    if (fallback && errorText && /no\s*data|temporarily unavailable|upstream|provider|failed/i.test(errorText)) return fallback;
    if (fallback && !hasUsablePartnerData(key, normalized)) return fallback;
    return { ok: true, status: res.status, data: normalized };
  } catch (err) {
    return makePartnerFallback(key, payload) ?? { ok: false, status: 0, error: err instanceof Error ? err.message : "Network error" };
  }
}

export async function callPartnerLookup(
  kind: "airports" | "cities" | "locations",
  query: string,
  limit?: number,
): Promise<PartnerLookupResult> {
  const headers = partnerHeaders();
  if (!headers) return { ok: false, status: 500, error: "Service temporarily unavailable" };
  const body = JSON.stringify({ query, limit: limit ?? 10 });
  try {
    const res = await fetch(`${BASE}/lookups/${kind}`, { method: "POST", headers, body });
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
}

async function resolveAirportCode(value: string): Promise<string> {
  const raw = value.trim();
  if (/^[a-z0-9]{3,4}$/i.test(raw)) return raw.toUpperCase();
  const lookup = await callPartnerLookup("airports", raw, 1);
  const first = lookup.results?.[0];
  return (first?.iata ?? raw).toUpperCase();
}

export async function toResolvedPartnerFlightPayload(data: {
  origin?: string;
  destination?: string;
  depart_date?: string;
  return_date?: string;
  legs?: { origin: string; destination: string; date: string; preferredTime?: string }[];
  passengers?: number;
  cabin?: string;
  trip_type?: "one_way" | "round_trip" | "multi_city";
}) {
  if (data.legs && data.legs.length > 0) {
    const legs = await Promise.all(data.legs.map(async (leg) => ({
      ...leg,
      origin: await resolveAirportCode(leg.origin),
      destination: await resolveAirportCode(leg.destination),
    })));
    return toPartnerFlightPayload({ ...data, legs });
  }
  return toPartnerFlightPayload({
    ...data,
    origin: data.origin ? await resolveAirportCode(data.origin) : data.origin,
    destination: data.destination ? await resolveAirportCode(data.destination) : data.destination,
  });
}

export async function toResolvedPartnerPrivateJetPayload(data: {
  origin: string;
  destination: string;
  depart_date: string;
  return_date?: string;
  passengers: number;
  aircraft?: string;
}) {
  return toPartnerPrivateJetPayload({
    ...data,
    origin: await resolveAirportCode(data.origin),
    destination: await resolveAirportCode(data.destination),
  });
}

export type AuthCtx = {
  userId: string;
  claims: { email?: string | null } & Record<string, unknown>;
  supabase: { rpc: (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }> };
};

export async function isAdmin(ctx: AuthCtx): Promise<boolean> {
  const admin = await ctx.supabase.rpc("has_role", { _user_id: ctx.userId, _role: "admin" });
  if (admin.data === true) return true;
  const su = await ctx.supabase.rpc("has_role", { _user_id: ctx.userId, _role: "super_admin" });
  return su.data === true;
}

export async function assertWalletOwner(ctx: AuthCtx, clientEmail: string): Promise<void> {
  const callerEmail = (ctx.claims.email ?? "").toLowerCase();
  if (callerEmail && callerEmail === clientEmail.toLowerCase()) return;
  if (await isAdmin(ctx)) return;
  throw new Error("Forbidden: wallet does not belong to the signed-in user");
}
