import { expect, test } from "vitest";

import { isJsonObject } from "./isJsonObject.ts";

test("tells objects from arrays, null and primitive values", () => {
  expect(isJsonObject({})).toBe(true);
  expect(isJsonObject([])).toBe(false);
  expect(isJsonObject(null)).toBe(false);
  expect(isJsonObject("object")).toBe(false);
});
