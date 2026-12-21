import { expect, test } from "vitest";

import { errorMessage } from "./errorMessage.ts";

test("returns the message of an error", () => {
  expect(errorMessage(new Error("Broken"))).toBe("Broken");
});

test("returns any other value as a string", () => {
  expect(errorMessage(404)).toBe("404");
});
