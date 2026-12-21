import { expect, test } from "vitest";

import { TEMPLATE_MANIFEST } from "../../test/templateFileMap.ts";
import { selectedSectionList } from "./selectedSectionList.ts";

test("lists the selected sections in order, those of child questions first, even under a section that isn't selected", () => {
  expect(
    selectedSectionList(TEMPLATE_MANIFEST.questions, {
      client: false,
      server: false,
      template: false,
    }),
  ).toEqual([
    { remove: ["src/client/server.ts"] },
    {
      patch: { "package.json": { scripts: { dev: null } } },
      remove: ["src/client/"],
    },
    { remove: ["template.json"] },
  ]);
  expect(
    selectedSectionList(TEMPLATE_MANIFEST.questions, {
      client: true,
      server: true,
      template: true,
    }),
  ).toEqual([
    { commands: ["echo server > server.txt"] },
    expect.objectContaining({ questions: expect.any(Array) }),
  ]);
});
