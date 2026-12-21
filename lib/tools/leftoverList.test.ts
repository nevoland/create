import { expect, test } from "vitest";

import { leftoverList } from "./leftoverList.ts";

test("lists the placeholders and the lines that look like markers, with their line number", () => {
  expect(
    leftoverList(
      [
        "# {{titel}}",
        "run: ${{ github.ref }}",
        "{{a}} and {{b.c}}",
        "  // part:client and more",
        "<!-- /part: client -->",
        "{{ spaced }}",
      ].join("\n"),
    ),
  ).toEqual([
    { line: 1, text: "{{titel}}" },
    { line: 3, text: "{{a}}" },
    { line: 3, text: "{{b.c}}" },
    { line: 4, text: "// part:client and more" },
    { line: 5, text: "<!-- /part: client -->" },
  ]);
});

test("finds nothing in a text without placeholders or markers", () => {
  expect(leftoverList("Text\n${{ github.ref }}\n")).toEqual([]);
  expect(leftoverList("Text")).toEqual([]);
});
