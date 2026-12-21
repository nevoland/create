import { expect, test } from "vitest";

import { TEMPLATE_MANIFEST } from "../../test/templateFileMap.ts";
import { checkManifest } from "./checkManifest.ts";

/**
 * Returns the problems that `checkManifest` lists for `value`, one per line.
 */
function problemList(value: unknown): string[] {
  try {
    checkManifest(value, "template.json");
    return [];
  } catch (error) {
    return (error as Error).message
      .split("\n")
      .slice(1)
      .map((line) => line.replace(/^ {2}- /, ""));
  }
}

test("returns a valid manifest as it is", () => {
  expect(checkManifest(TEMPLATE_MANIFEST, "template.json")).toBe(
    TEMPLATE_MANIFEST,
  );
});

test("lists every problem of the structure of the manifest, with its path", () => {
  expect(() => checkManifest([], "template.json")).toThrow(
    "template.json has problems:\n  - The manifest isn't a JSON object.",
  );
  expect(problemList({ commands: "npm install", other: true })).toEqual([
    'The manifest has an unknown "other" key.',
    'The manifest has an invalid "commands": "npm install".',
    'The manifest misses its "questions" key.',
  ]);
  expect(
    problemList({
      questions: [
        null,
        { name: "name", type: "text" },
        { message: "Name?", type: "input" },
        { name: "1st", type: "input" },
        { name: "name", pattern: "(", prefill: "always", type: "input" },
        { default: "yes", name: "client", type: "confirm" },
        { name: "kind", type: "select" },
        { choices: [], name: "kind", type: "select" },
        {
          choices: [{ checked: "yes", value: "a" }, "b", { name: "c" }],
          name: "tools",
          shortcuts: { all: "a", other: "o" },
          type: "checkbox",
        },
        {
          choices: [{ checked: true, value: "a" }],
          name: "kind",
          type: "select",
        },
      ],
    }),
  ).toEqual([
    "Question 1 isn't an object.",
    'Question 2 has an unknown type, "text", rather than checkbox, confirm, input or select.',
    'Question 3 misses its "name" key.',
    'Question "1st" has an invalid "name": "1st".',
    'Question "name" has an invalid "pattern": "(".',
    'Question "name" has an invalid "prefill": "always".',
    'Question "client" has an invalid "default": "yes".',
    'Question "kind" misses its "choices" key.',
    'Question "kind" has an invalid "choices": [].',
    'Question "tools" has an invalid "shortcuts": {"all":"a","other":"o"}.',
    'Question "kind", choice 1 has an unknown "checked" key.',
  ]);
});

test("checks the choices and sections, child questions included", () => {
  expect(
    problemList({
      questions: [
        {
          choices: [{ checked: "yes", value: "a" }, "b", { name: "c" }],
          name: "tools",
          type: "checkbox",
        },
        {
          false: { delete: ["src/"] },
          name: "client",
          true: {
            commands: [1],
            patch: { "package.json": [] },
            questions: [{ name: "server", true: [], type: "confirm" }],
            remove: ["../outside", "/root", "./here", "src/./client"],
          },
          type: "confirm",
        },
        {
          choices: [{ true: { questions: [{ type: "input" }] }, value: "a" }],
          name: "kind",
          type: "select",
        },
      ],
    }),
  ).toEqual([
    'Question "tools", choice 1 has an invalid "checked": "yes".',
    'Question "tools", choice 2 isn\'t an object.',
    'Question "tools", choice 3 misses its "value" key.',
    'Question "client", section "true" has an invalid "commands": [1].',
    'Question "client", section "true" has an invalid "patch": {"package.json":[]}.',
    'Question "client", section "true" has an invalid "remove": ["../outside","/root","./here","src/./client"].',
    'Question "client", section "false" has an unknown "delete" key.',
    'Question "kind", choice 1, section "true", question 1 misses its "name" key.',
  ]);
  expect(
    problemList({
      questions: [
        {
          name: "client",
          true: { questions: [{ name: "server", true: [], type: "confirm" }] },
          type: "confirm",
        },
      ],
    }),
  ).toEqual(['Question "server" has an invalid "true": [].']);
});

test("lists the names that repeat, or that create takes, and the defaults that refer to unknown answers", () => {
  expect(
    problemList({
      questions: [
        { name: "name", type: "input" },
        {
          name: "client",
          true: { questions: [{ name: "name", type: "input" }] },
          type: "confirm",
        },
        { name: "yes", type: "confirm" },
        { name: "no-client", type: "confirm" },
        {
          default: ["{{folder}}-{{name}}", "{{title}} {{client}} {{later}}"],
          name: "title",
          type: "input",
        },
        { name: "later", type: "input" },
        {
          choices: [{ value: "a" }, { value: "a" }, { value: "b" }],
          default: "c",
          name: "kind",
          type: "select",
        },
        {
          choices: [{ value: "a" }, { value: "a" }],
          name: "tools",
          type: "checkbox",
        },
      ],
    }),
  ).toEqual([
    'Question "name" isn\'t the only one with its name.',
    'Question "yes" can\'t take the name of an option of create.',
    'Question "no-client" can\'t start with "no-", which negates a flag.',
    'Question "title" has {{title}} in its default, which is neither the answer of an earlier input or select question nor one of {{folder}}, {{git.author}}, {{github.description}}, {{origin.name}}, {{origin.owner}}.',
    'Question "title" has {{client}} in its default, which is neither the answer of an earlier input or select question nor one of {{folder}}, {{git.author}}, {{github.description}}, {{origin.name}}, {{origin.owner}}.',
    'Question "title" has {{later}} in its default, which is neither the answer of an earlier input or select question nor one of {{folder}}, {{git.author}}, {{github.description}}, {{origin.name}}, {{origin.owner}}.',
    'Question "kind" has more than one "a" choice.',
    'Question "kind" defaults to "c", which is none of its choices.',
    'Question "tools" has more than one "a" choice.',
  ]);
});
