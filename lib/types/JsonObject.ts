import type { JsonValue } from "./JsonValue.ts";

/**
 * A JSON object, such as the content of `package.json`.
 */
export interface JsonObject {
  [key: string]: JsonValue;
}
