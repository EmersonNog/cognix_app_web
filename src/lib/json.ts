/** The one JSON object guard of the web app: objects, not arrays or null. Fields stay `unknown`. */
export function isJsonObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
