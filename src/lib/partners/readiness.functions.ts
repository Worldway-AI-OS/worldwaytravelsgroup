import { createServerFn } from "@tanstack/react-start";
import type { PartnerReadiness } from "./types";

/**
 * Public, non-sensitive connector readiness summary for the executive console.
 * Never returns secret values — only whether each required credential is present.
 */
export const getPartnerReadiness = createServerFn({ method: "GET" }).handler(
  async (): Promise<PartnerReadiness> => {
    const { PARTNER_CONNECTORS } = await import("./registry");
    const { missingSecrets, resolveMode } = await import("./runtime.server");
    return {
      generatedAt: new Date().toISOString(),
      partners: PARTNER_CONNECTORS.map((cfg) => {
        const missing = missingSecrets(cfg);
        return {
          id: cfg.id,
          name: cfg.name,
          category: cfg.category,
          summary: cfg.summary,
          contractStatus: cfg.contractStatus,
          authKind: cfg.auth.kind,
          capabilities: cfg.capabilities,
          collections: cfg.collections,
          mode: resolveMode(cfg),
          credentialsRequired: cfg.auth.secrets.length,
          credentialsConfigured: cfg.auth.secrets.length - missing.length,
          awaiting: missing.length > 0,
        };
      }),
    };
  },
);
