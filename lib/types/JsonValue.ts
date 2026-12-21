import type { JsonObject } from "./JsonObject.ts";

/**
 * A JSON value, as `JSON.parse` returns it.
 */
export type JsonValue =
  | boolean
  | JsonObject
  | JsonValue[]
  | number
  | string
  | null;
