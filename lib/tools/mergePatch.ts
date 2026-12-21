import type { JsonObject, JsonValue } from "../types.ts";
import { isJsonObject } from "./isJsonObject.ts";

/**
 * Returns `target` changed by `patch`, a JSON Merge Patch (RFC 7386): a key that the patch sets to `null` is deleted, any other key is set, objects being merged the same way, and a patch that isn't an object replaces the target. Keys keep their order, and new ones come last.
 */
export function mergePatch(
  target: JsonValue | undefined,
  patch: JsonValue,
): JsonValue {
  if (!isJsonObject(patch)) {
    return patch;
  }
  return Object.entries(patch).reduce<JsonObject>(
    (result, [key, value]) => {
      if (value == null) {
        return Object.fromEntries(
          Object.entries(result).filter(([resultKey]) => resultKey !== key),
        );
      }
      return { ...result, [key]: mergePatch(result[key], value) };
    },
    isJsonObject(target) ? target : {},
  );
}
