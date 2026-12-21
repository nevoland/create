import { expect, test } from "vitest";

import { createTempDirectory } from "../../test/createTempDirectory.ts";
import { TEMPLATE_MANIFEST } from "../../test/templateFileMap.ts";
import { readManifest } from "./readManifest.ts";

test("reads the manifest of a template", async () => {
  const root = await createTempDirectory({
    "template.json": TEMPLATE_MANIFEST,
  });
  expect(await readManifest(root)).toEqual(TEMPLATE_MANIFEST);
});

test("rejects a missing, invalid or inconsistent manifest", async () => {
  const cases: [Record<string, unknown>, string][] = [
    [
      {},
      "has no template.json, so it's neither the template nor a repository made from it.",
    ],
    [{ "template.json": "{" }, "template.json isn't valid JSON: "],
    [
      { "template.json": { questions: {} } },
      'The manifest has an invalid "questions": {}.',
    ],
  ];
  await Promise.all(
    cases.map(async ([fileMap, message]) => {
      const root = await createTempDirectory(fileMap);
      await expect(readManifest(root)).rejects.toThrow(message);
    }),
  );
});
