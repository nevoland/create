import { expect, test } from "vitest";

import { TEMPLATE_MANIFEST } from "../../test/templateFileMap.ts";
import { helpText } from "./helpText.ts";

test("points to the schema of the installed major version", () => {
  expect(helpText("2.3.1")).toContain(
    "https://cdn.jsdelivr.net/npm/@nevoland/create@2/schemas/template.json",
  );
});

test("shows the folder as optional, its name being asked without it", () => {
  const text = helpText("1.0.0");
  expect(text).toContain("npm init @nevoland [<folder>] [-- <options>]");
  expect(text).toContain("Elsewhere, the name of the project is asked");
});

test("describes the options of create", () => {
  const text = helpText("1.0.0");
  [
    "--answers <file>",
    "--yes",
    "--no-commit",
    "--from <address>",
    "--ref",
    "--version",
  ].forEach((option) => {
    expect(text).toContain(option);
  });
  expect(text).not.toContain("Options that answer the questions");
});

test("lists the options of the questions with a message, when given", () => {
  const text = helpText("1.0.0", [
    ...TEMPLATE_MANIFEST.questions,
    {
      choices: [{ value: "npm" }, { value: "github" }],
      message: "Registry?",
      name: "registry",
      type: "select",
    },
    {
      choices: [{ value: "a" }, { value: "b" }],
      message: "Tools?",
      name: "tools",
      type: "checkbox",
    },
  ]);
  expect(text).toContain("--name <text>             Name of the project?");
  expect(text).toContain("--[no-]client             Does it have a client?");
  expect(text).toContain("--[no-]server");
  expect(text).toContain(
    "--registry <value>        Registry? One of npm, github",
  );
  expect(text).toContain(
    "--tools <values>          Tools? Some of a, b, separated by commas",
  );
  expect(text).not.toContain("--[no-]template");
});
