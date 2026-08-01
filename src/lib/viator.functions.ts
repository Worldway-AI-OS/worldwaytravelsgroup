import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const searchSchema = z.object({
  destination: z.string().max(120).optional(),
  destinationId: z.number().int().positive().optional(),
  q: z.string().max(120).optional(),
  startDate: z.string().max(20).optional(),
  endDate: z.string().max(20).optional(),
  priceMin: z.number().min(0).optional(),
  priceMax: z.number().min(0).optional(),
  tags: z.array(z.number().int()).max(20).optional(),
  flags: z.array(z.string().max(40)).max(10).optional(),
  sort: z
    .enum(["DEFAULT", "PRICE", "TRAVELER_RATING", "ITINERARY_DURATION", "REVIEW_AVG_RATING"])
    .optional(),
  order: z.enum(["ASCENDING", "DESCENDING"]).optional(),
  page: z.number().int().min(1).max(200).optional(),
  pageSize: z.number().int().min(1).max(50).optional(),
  currency: z.string().max(3).optional(),
});

export const searchViatorProducts = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => searchSchema.parse(d ?? {}))
  .handler(async ({ data }) => {
    const { searchViator } = await import("./viator.server");
    return searchViator(data);
  });

export const viatorDestinationSuggest = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({ q: z.string().max(80), limit: z.number().int().min(1).max(15).optional() }).parse(d),
  )
  .handler(async ({ data }) => {
    const { suggestDestinations, viatorConfigured } = await import("./viator.server");
    if (!viatorConfigured()) return { configured: false, results: [] };
    return { configured: true, results: await suggestDestinations(data.q, data.limit ?? 8) };
  });

export const getViatorConnectorStatus = createServerFn({ method: "GET" }).handler(async () => {
  const { viatorStatus } = await import("./viator.server");
  return viatorStatus();
});
