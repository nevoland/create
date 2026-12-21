import { expect, test } from "vitest";

import { mergePatch } from "./mergePatch.ts";

test("deletes the keys set to null, sets the others and merges objects, keeping the order of the keys", () => {
  const result = mergePatch(
    {
      dependencies: { pino: "^9", react: "^19" },
      name: "foundation",
      private: true,
      scripts: { dev: "with", start: "node" },
    },
    {
      dependencies: { pino: null },
      description: "{{description}}",
      name: "{{package}}",
      scripts: { dev: "vite", start: null },
    },
  );
  expect(result).toEqual({
    dependencies: { react: "^19" },
    description: "{{description}}",
    name: "{{package}}",
    private: true,
    scripts: { dev: "vite" },
  });
  expect(Object.keys(result as object)).toEqual([
    "dependencies",
    "name",
    "private",
    "scripts",
    "description",
  ]);
});

test("replaces the target with a patch that isn't an object, and a target that isn't one with an object", () => {
  expect(mergePatch({ keywords: { a: 1 } }, { keywords: ["a"] })).toEqual({
    keywords: ["a"],
  });
  expect(mergePatch(["a"], { a: 1 })).toEqual({ a: 1 });
  expect(mergePatch(undefined, { a: { b: null, c: 1 } })).toEqual({
    a: { c: 1 },
  });
});
