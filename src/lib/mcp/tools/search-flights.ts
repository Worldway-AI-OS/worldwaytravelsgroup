import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";

export default defineTool({
  name: "search_flights",
  title: "Search flights",
  description: "Search live flight inventory across suppliers via the Worldway partner network.",
  inputSchema: {
    from: z.string().min(3).describe("Origin IATA code or city name, e.g. LHR or London."),
    to: z.string().min(3).describe("Destination IATA code or city name, e.g. DXB or Dubai."),
    departDate: z.string().describe("Outbound date in YYYY-MM-DD."),
    returnDate: z.string().optional().describe("Return date in YYYY-MM-DD for round-trip."),
    adults: z.number().int().min(1).max(9).default(1),
    cabin: z.enum(["economy", "premium_economy", "business", "first"]).default("economy"),
  },
  annotations: { readOnlyHint: true, openWorldHint: true },
  handler: async (input) => {
    const { searchFlights } = await import("@/lib/wwl.functions");
    const res = await searchFlights({ data: input as never });
    return {
      content: [{ type: "text", text: JSON.stringify(res) }],
      structuredContent: res as Record<string, unknown>,
      isError: !(res as { ok?: boolean })?.ok,
    };
  },
});