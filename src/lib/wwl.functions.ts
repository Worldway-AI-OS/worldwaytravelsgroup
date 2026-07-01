import { createServerFn } from "@tanstack/react-start";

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
} as const;

type EndpointKey = keyof typeof ENDPOINTS;

type Json = null | string | number | boolean | Json[] | { [k: string]: Json };
export type PartnerResult = {
  ok: boolean;
  status: number;
  error?: string;
  data?: Json;
};

async function callPartner(key: EndpointKey, payload: unknown): Promise<PartnerResult> {
  const apiKey = process.env.WWL_PARTNER_API_KEY;
  if (!apiKey) {
    return { ok: false, status: 500, error: "WWL_PARTNER_API_KEY is not configured" };
  }
  try {
    const res = await fetch(`${BASE}${ENDPOINTS[key]}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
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

export const searchFlights = createServerFn({ method: "POST" })
  .inputValidator((d: Record<string, unknown>) => d)
  .handler(({ data }) => callPartner("flights", data));

export const searchHotels = createServerFn({ method: "POST" })
  .inputValidator((d: Record<string, unknown>) => d)
  .handler(({ data }) => callPartner("hotels", data));

export const searchActivities = createServerFn({ method: "POST" })
  .inputValidator((d: Record<string, unknown>) => d)
  .handler(({ data }) => callPartner("activities", data));

export const searchTransfers = createServerFn({ method: "POST" })
  .inputValidator((d: Record<string, unknown>) => d)
  .handler(({ data }) => callPartner("transfers", data));

export const buildTrip = createServerFn({ method: "POST" })
  .inputValidator((d: Record<string, unknown>) => d)
  .handler(({ data }) => callPartner("tripBuilder", data));

export const searchBuses = createServerFn({ method: "POST" })
  .inputValidator((d: Record<string, unknown>) => d)
  .handler(({ data }) => callPartner("buses", data));

export const quotePrivateJet = createServerFn({ method: "POST" })
  .inputValidator((d: Record<string, unknown>) => d)
  .handler(({ data }) => callPartner("privateJets", data));

export const conciergeChat = createServerFn({ method: "POST" })
  .inputValidator((d: Record<string, unknown>) => d)
  .handler(({ data }) => callPartner("concierge", data));