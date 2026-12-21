import { expect, test } from "vitest";

import { escapeFromPath } from "./escapeFromPath.ts";

const VALUE = 'A "quoted" <title> & a \\ slash';

test("escapes values as in JSON strings for JavaScript, TypeScript and JSON files", () => {
  ["package.json", "src/App.tsx", "vite.config.ts", "file.CJS"].forEach(
    (path) => {
      expect(escapeFromPath(path)(VALUE)).toBe(
        'A \\"quoted\\" <title> & a \\\\ slash',
      );
    },
  );
});

test("escapes values as HTML text for markup files", () => {
  expect(escapeFromPath("src/index.html")(VALUE)).toBe(
    "A &quot;quoted&quot; &lt;title&gt; &amp; a \\ slash",
  );
});

test("leaves values as they are for other files", () => {
  ["README.md", ".github/workflows/checks.yml", "LICENSE"].forEach((path) => {
    expect(escapeFromPath(path)(VALUE)).toBe(VALUE);
  });
});
