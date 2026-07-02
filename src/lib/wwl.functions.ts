import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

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
  .inputValidator((d: unknown) => clientIdSchema.parse(d))
  .handler(({ data }) => callPartner("walletBalance", data));

export const walletTransactions = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => clientIdSchema.extend({ limit: z.number().int().min(1).max(100).optional() }).parse(d))
  .handler(({ data }) => callPartner("walletTransactions", data));

export const createTopup = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => topupSchema.parse(d))
  .handler(({ data }) => {
    const key = data.method === "razorpay" ? "topupRazorpay" : "topupPaypal";
    return callPartner(key, data);
  });

export const verifyTopup = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({
      method: z.enum(["razorpay", "paypal"]),
      reference: z.string().min(1).max(200),
      clientEmail: z.string().email().max(255),
    }).parse(d),
  )
  .handler(({ data }) => callPartner("topupVerify", data));