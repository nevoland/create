import { expect, test } from "vitest";

import { sameRepository } from "./sameRepository.ts";

test("compares repositories by owner and name, whatever their address", () => {
  expect(
    sameRepository(
      "git@github.com:nevoland/foundation.git",
      "https://github.com/Nevoland/Foundation",
    ),
  ).toBe(true);
  expect(
    sameRepository(
      "https://github.com/nevoland/foundation.git",
      "https://github.com/nevoland/create.git",
    ),
  ).toBe(false);
  expect(sameRepository("", "")).toBe(false);
});
