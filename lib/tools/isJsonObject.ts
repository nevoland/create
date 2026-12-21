import type { JsonObject } from "../types.ts";

/**
 * Tells whether `value` is a JSON object, rather than an array, `null` or a primitive value.
 */
export function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value != null && !Array.isArray(value);
}
