const API = "https://api.hubapi.com";
const TIMEOUT_MS = 10_000;
const RETRY_DELAY_MS = 500;

export class HubSpotError extends Error {
  status: number;
  constructor(status: number, category: string) {
    super(`HubSpot ${status} ${category}`);
    this.status = status;
  }
}

/** Calls HubSpot, retrying once. A failed create is not retried: it may have worked and would be duplicated. */
export async function hubspot<T>(method: "GET" | "POST" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<T> {
  const token = process.env.HUBSPOT_ACCESS_TOKEN;
  if (!token) throw new Error("HUBSPOT_ACCESS_TOKEN is missing");
  const safeToRepeat = method !== "POST" || path.endsWith("/read");

  for (let attempt = 1; ; attempt++) {
    let error: Error;
    let retry = safeToRepeat;
    try {
      const response = await fetch(API + path, {
        method,
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (response.ok) return (response.status === 204 ? undefined : await response.json()) as T;
      // Only the category is kept: HubSpot messages can include the lead's data.
      const { category = "" } = (await response.json().catch(() => ({}))) as { category?: string };
      error = new HubSpotError(response.status, category);
      retry = response.status === 429 || (safeToRepeat && response.status >= 500);
    } catch (cause) {
      error = cause instanceof Error ? cause : new Error(String(cause));
    }
    if (!retry || attempt === 2) throw error;
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
  }
}
