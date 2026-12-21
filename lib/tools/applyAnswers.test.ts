import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";

import { expect, test } from "vitest";

import { createGitRepository } from "../../test/createGitRepository.ts";
import {
  TEMPLATE_FILE_MAP,
  TEMPLATE_MANIFEST,
} from "../../test/templateFileMap.ts";
import type { Manifest } from "../types.ts";
import { applyAnswers } from "./applyAnswers.ts";

const ANSWER_MAP = {
  client: false,
  name: "my-lib",
  owner: "me",
  server: false,
  template: false,
  title: 'My "lib"',
};

test("removes, patches, keeps the regions of the answers and fills the placeholders", async () => {
  const root = await createGitRepository(TEMPLATE_FILE_MAP);
  expect(await applyAnswers(root, TEMPLATE_MANIFEST, ANSWER_MAP)).toEqual({
    changedList: ["README.md", "package.json"],
    removedList: [
      "src/client/main.ts",
      "src/client/server.ts",
      "template.json",
    ],
  });
  expect(await readFile(join(root, "README.md"), "utf8")).toBe(
    '# My "lib"\n\n',
  );
  expect(await readFile(join(root, "package.json"), "utf8")).toBe(
    `${JSON.stringify({ name: "my-lib", private: true, scripts: { test: "vitest" } }, null, 2)}\n`,
  );
  expect(
    await readFile(join(root, ".github/workflows/checks.yml"), "utf8"),
  ).toBe("run: echo ${{ github.ref }}\n");
  await expect(stat(join(root, "src"))).rejects.toThrow("ENOENT");
});

test("keeps the regions of the parts answered yes, and escapes the values for each file", async () => {
  const root = await createGitRepository({
    ...TEMPLATE_FILE_MAP,
    "src/lib.ts": "export const lib = true;\n",
  });
  expect(
    await applyAnswers(root, TEMPLATE_MANIFEST, {
      ...ANSWER_MAP,
      client: true,
    }),
  ).toEqual({
    changedList: ["README.md", "package.json", "src/client/main.ts"],
    removedList: ["src/client/server.ts", "template.json"],
  });
  expect(await readFile(join(root, "README.md"), "utf8")).toBe(
    '# My "lib"\n\nRun `npm run dev` for the client.\n',
  );
  expect(await readFile(join(root, "src/client/main.ts"), "utf8")).toBe(
    'export const title = "My \\"lib\\"";\n',
  );
  expect((await stat(join(root, "src/client"))).isDirectory()).toBe(true);
});

test("leaves binary files as they are", async () => {
  const binary = "\u0000{{name}}";
  const root = await createGitRepository({
    "image.png": binary,
    "README.md": "# {{name}}\n",
  });
  expect(
    await applyAnswers(
      root,
      { questions: [{ name: "name", type: "input" }] },
      { name: "my-lib" },
    ),
  ).toEqual({ changedList: ["README.md"], removedList: [] });
  expect(await readFile(join(root, "image.png"), "utf8")).toBe(binary);
});

test("drops the patches of the files that a section removes", async () => {
  const root = await createGitRepository({
    "config/settings.json": "{}",
    "README.md": "# Title\n",
  });
  expect(
    await applyAnswers(
      root,
      {
        questions: [
          {
            false: { patch: { "config/settings.json": { mode: "plain" } } },
            name: "fancy",
            type: "confirm",
          },
          { false: { remove: ["config/"] }, name: "config", type: "confirm" },
        ],
      },
      { config: false, fancy: false },
    ),
  ).toEqual({ changedList: [], removedList: ["config/settings.json"] });
  await expect(stat(join(root, "config"))).rejects.toThrow("ENOENT");
});

test("keeps the keys of patched files in their order, even those that a section deletes and a later one sets again", async () => {
  const root = await createGitRepository({
    "package.json": `${JSON.stringify({ name: "app", scripts: { dev: "vite", test: "vitest" } }, null, 2)}\n`,
  });
  expect(
    await applyAnswers(
      root,
      {
        questions: [
          {
            false: { patch: { "package.json": { scripts: { dev: null } } } },
            name: "client",
            type: "confirm",
          },
          {
            name: "server",
            true: {
              patch: {
                "package.json": {
                  description: "An application",
                  scripts: { dev: "node watch.js" },
                },
              },
            },
            type: "confirm",
          },
        ],
      },
      { client: false, server: true },
    ),
  ).toEqual({ changedList: ["package.json"], removedList: [] });
  expect(await readFile(join(root, "package.json"), "utf8")).toBe(
    [
      "{",
      '  "name": "app",',
      '  "scripts": {',
      '    "dev": "node watch.js",',
      '    "test": "vitest"',
      "  },",
      '  "description": "An application"',
      "}",
      "",
    ].join("\n"),
  );
});

test("rejects what doesn't fit the template before changing any file", async () => {
  const fileMap = {
    "config/settings.json": "{}",
    "README.md": "# {{title}}\n",
  };
  const manifestOf = (section: object): Manifest => ({
    questions: [
      { name: "title", type: "input" },
      { false: section, name: "client", type: "confirm" },
    ],
  });
  const cases: [Manifest, string][] = [
    [
      manifestOf({ remove: ["missing/", "config"] }),
      'The template doesn\'t fit these answers:\n  - "missing/" is in a remove list, but the template has no such file or folder.',
    ],
    [
      manifestOf({ patch: { "missing.json": {} } }),
      'The template doesn\'t fit these answers:\n  - "missing.json" has a patch, but the template has no such file.',
    ],
    [
      manifestOf({ patch: { "README.md": { title: "Title" } } }),
      "README.md has a patch, but it isn't strict JSON (",
    ],
  ];
  await Promise.all(
    cases.map(async ([manifest, message]) => {
      const root = await createGitRepository(fileMap);
      await expect(
        applyAnswers(root, manifest, { client: false, title: "Title" }),
      ).rejects.toThrow(message);
      expect(await readFile(join(root, "README.md"), "utf8")).toBe(
        "# {{title}}\n",
      );
    }),
  );
});

test("rejects the placeholders and markers left", async () => {
  const root = await createGitRepository({
    "notes.md": "{{titel}}\n<!-- part:client extra -->\n",
    "README.md": "# {{title}}\n",
  });
  await expect(
    applyAnswers(
      root,
      {
        questions: [
          { name: "title", type: "input" },
          { name: "client", type: "confirm" },
        ],
      },
      { client: true, title: "Title" },
    ),
  ).rejects.toThrow(
    "The template leaves placeholders or markers that no question answers:\n  notes.md:1: {{titel}}\n  notes.md:2: <!-- part:client extra -->",
  );
  expect(await readFile(join(root, "README.md"), "utf8")).toBe("# {{title}}\n");
});
