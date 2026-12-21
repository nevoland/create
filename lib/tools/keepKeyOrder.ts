import type { JsonValue } from "../types.ts";
import { isJsonObject } from "./isJsonObject.ts";

/**
 * Returns `value`, a changed copy of `original`, with the keys of its objects in the order of the matching objects of `original`, at any depth: the keys that `original` has come first, in its order, even when a change deleted and set them again, and the new keys after them. Arrays, and the objects that replace another kind of value, stay as they are.
 */
export function keepKeyOrder(
  value: JsonValue,
  original: JsonValue | undefined,
): JsonValue {
  if (!isJsonObject(value) || !isJsonObject(original)) {
    return value;
  }
  const originalKeyList = Object.keys(original);
  const rank = (key: string) => {
    const index = originalKeyList.indexOf(key);
    return index === -1 ? originalKeyList.length : index;
  };
  return Object.fromEntries(
    Object.entries(value)
      .sort(([a], [b]) => rank(a) - rank(b))
      .map(([key, child]) => [key, keepKeyOrder(child, original[key])]),
  );
}
