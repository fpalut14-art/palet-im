export type AiOperation =
  | "listingDescription"
  | "productTypeSuggestion"
  | "dimensionSuggestion"
  | "supplierMatch"
  | "customerSuggestion"
  | "marketSummary"
  | "weeklyPerformance"
  | "listingRisk"
  | "searchExpansion"
  | "messageReply";

export type AiInput = {
  operation: AiOperation;
  locale: "tr-TR";
  facts: Readonly<Record<string, string | number | boolean>>;
};

export type AiSuggestion = {
  text: string;
  requiresUserApproval: true;
};

export interface AiProvider {
  suggest(input: AiInput): Promise<AiSuggestion>;
}

export function createAiProvider(config: { endpoint?: string; token?: string }): AiProvider | null {
  if (!config.endpoint || !config.token) return null;
  const endpoint = new URL(config.endpoint);
  if (endpoint.protocol !== "https:" || endpoint.username || endpoint.password) {
    throw new Error("Yapay zekâ sağlayıcısı HTTPS adresi gerektirir.");
  }
  const bearer = config.token;
  return {
    async suggest(input) {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { Authorization: "Bearer " + bearer, "Content-Type": "application/json" },
        redirect: "error",
        signal: AbortSignal.timeout(12_000),
        body: JSON.stringify(input),
      });
      if (!response.ok) throw new Error("Yapay zekâ sağlayıcısı isteği tamamlayamadı.");
      const result: unknown = await response.json();
      if (!result || typeof result !== "object" || !("text" in result) ||
          typeof result.text !== "string" || !result.text.trim() || result.text.length > 5000) {
        throw new Error("Yapay zekâ sağlayıcısı geçersiz yanıt döndürdü.");
      }
      return { text: result.text.trim(), requiresUserApproval: true };
    },
  };
}
