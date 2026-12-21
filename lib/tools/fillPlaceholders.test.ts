import { expect, test } from "vitest";

import { fillPlaceholders } from "./fillPlaceholders.ts";

test("fills the placeholders that the values name, and leaves the others and the expressions of workflows", () => {
  expect(
    fillPlaceholders(
      "{{name}}: {{title}} {{other}} ${{ github.ref }} ${{name}}",
      { name: "my-lib", title: '"Lib"' },
    ),
  ).toBe('my-lib: "Lib" {{other}} ${{ github.ref }} ${{name}}');
});

test("escapes the values", () => {
  expect(
    fillPlaceholders('"{{title}}"', { title: '"Lib"' }, (value) =>
      JSON.stringify(value).slice(1, -1),
    ),
  ).toBe('"\\"Lib\\""');
});
