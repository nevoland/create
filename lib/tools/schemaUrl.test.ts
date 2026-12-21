import { expect, test } from "vitest";

import { schemaUrl } from "./schemaUrl.ts";

test("points to the schema of the major version, or of the latest one for 0.0.0", () => {
  expect(schemaUrl("2.3.1", "template")).toBe(
    "https://cdn.jsdelivr.net/npm/@nevoland/create@2/schemas/template.json",
  );
  expect(schemaUrl("0.0.0", "template")).toBe(
    "https://cdn.jsdelivr.net/npm/@nevoland/create@latest/schemas/template.json",
  );
});
