import { expect, test } from "vitest";

import { applyMarkers } from "./applyMarkers.ts";

const PART_MAP = { client: true, server: false };

test("keeps the regions of the questions answered yes, and of the negated ones answered no, without their markers", () => {
  const text = [
    "# Title",
    "<!-- part:client -->",
    "Client",
    "<!-- /part:client -->",
    "<!-- part:server -->",
    "Server",
    "<!-- /part:server -->",
    "<!-- part:!server -->",
    "No server",
    "<!-- /part:!server -->",
    "",
  ].join("\n");
  expect(applyMarkers(text, PART_MAP, "README.md")).toBe(
    ["# Title", "Client", "No server", ""].join("\n"),
  );
});

test("reads the markers of each kind of comment, indented or not", () => {
  const text = [
    "import {",
    "  // part:client",
    "  client,",
    "  // /part:client",
    "  // part:server",
    "  server,",
    "  // /part:server",
    '} from "vite";',
    "# part:server",
    "SERVER_URL",
    "# /part:server",
    "{/* part:server */}",
    "<Server />",
    "{/* /part:server */}",
    "/* part:client */",
    ".client {}",
    "/* /part:client */",
  ].join("\n");
  expect(applyMarkers(text, PART_MAP, "file")).toBe(
    ["import {", "  client,", '} from "vite";', ".client {}"].join("\n"),
  );
});

test("removes the regions nested in a removed region", () => {
  const text = [
    "// part:server",
    "// part:client",
    "both",
    "// /part:client",
    "// /part:server",
    "end",
  ].join("\n");
  expect(applyMarkers(text, PART_MAP, "file.ts")).toBe("end");
});

test("leaves a text without markers as it is", () => {
  const text = "No markers\n// part of the text\n";
  expect(applyMarkers(text, PART_MAP, "file.ts")).toBe(text);
});

test("rejects markers that name no confirm question or don't pair", () => {
  const cases: [string, string][] = [
    [
      "<!-- part:docs -->",
      'README.md:1: "part:docs" names no confirm question.',
    ],
    [
      "<!-- /part:!docs -->",
      'README.md:1: "/part:!docs" names no confirm question.',
    ],
    ["<!-- /part:client -->", 'README.md:1: "/part:client" closes no region.'],
    [
      "<!-- part:client -->\n<!-- /part:server -->",
      'README.md:2: "/part:server" doesn\'t close "part:client" of line 1.',
    ],
    [
      "<!-- part:client -->\n<!-- /part:!client -->",
      'README.md:2: "/part:!client" doesn\'t close "part:client" of line 1.',
    ],
    [
      "Text\n<!-- part:client -->\nClient",
      'README.md:2: "part:client" is never closed.',
    ],
  ];
  cases.forEach(([text, message]) => {
    expect(() => applyMarkers(text, PART_MAP, "README.md")).toThrow(message);
  });
});
