import { expect, test } from "vitest";

import { keepKeyOrder } from "./keepKeyOrder.ts";

test("puts the keys back in the order of the original, at any depth, and the new keys after them", () => {
  const result = keepKeyOrder(
    {
      description: "My library",
      name: "my-lib",
      scripts: Object.fromEntries([
        ["test", "vitest"],
        ["dev", "node src/server/watch.js"],
      ]),
    },
    {
      name: "foundation",
      scripts: { dev: "vite", start: "node", test: "vitest" },
    },
  );
  expect(JSON.stringify(result)).toBe(
    '{"name":"my-lib","scripts":{"dev":"node src/server/watch.js","test":"vitest"},"description":"My library"}',
  );
});

test("leaves arrays, and the objects that replace another kind of value, as they are", () => {
  const value = Object.fromEntries([
    ["start", "node"],
    ["dev", "vite"],
  ]);
  expect(keepKeyOrder(value, ["dev", "start"])).toBe(value);
  expect(keepKeyOrder(value, undefined)).toBe(value);
  const list = [value];
  expect(keepKeyOrder(list, [{ dev: "vite", start: "node" }])).toBe(list);
});
