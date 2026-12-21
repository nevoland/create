import { expect, test } from "vitest";

import { defaultAnswer } from "./defaultAnswer.ts";

const VALUE_MAP: Readonly<Record<string, string>> = {
  empty: "",
  folder: "my-lib",
  name: "my-name",
};

function valueOf(name: string): string | undefined {
  return VALUE_MAP[name];
}

test("takes the first default of an input question whose placeholders all have a value", () => {
  expect(
    defaultAnswer(
      {
        default: ["{{origin.name}}", "{{empty}}", "{{folder}}-{{name}}"],
        name: "name",
        type: "input",
      },
      valueOf,
    ),
  ).toBe("my-lib-my-name");
  expect(
    defaultAnswer(
      { default: "Title of {{name}}", name: "title", type: "input" },
      valueOf,
    ),
  ).toBe("Title of my-name");
});

test("leaves an input question without a default that fits empty", () => {
  expect(
    defaultAnswer(
      { default: ["{{origin.owner}}"], name: "owner", type: "input" },
      valueOf,
    ),
  ).toBe("");
  expect(defaultAnswer({ name: "owner", type: "input" }, valueOf)).toBe("");
});

test("defaults a confirm question to yes, as Inquirer does", () => {
  expect(defaultAnswer({ name: "client", type: "confirm" }, valueOf)).toBe(
    true,
  );
  expect(
    defaultAnswer({ default: false, name: "client", type: "confirm" }, valueOf),
  ).toBe(false);
});

test("defaults a select question to its first choice that is enabled", () => {
  const choices = [
    { disabled: true, value: "a" },
    { value: "b" },
    { value: "c" },
  ];
  expect(
    defaultAnswer({ choices, name: "kind", type: "select" }, valueOf),
  ).toBe("b");
  expect(
    defaultAnswer(
      { choices, default: "c", name: "kind", type: "select" },
      valueOf,
    ),
  ).toBe("c");
  expect(
    defaultAnswer(
      {
        choices: [{ disabled: true, value: "a" }],
        name: "kind",
        type: "select",
      },
      valueOf,
    ),
  ).toBe("");
});

test("defaults a checkbox question to its checked choices", () => {
  expect(
    defaultAnswer(
      {
        choices: [
          { checked: true, value: "a" },
          { value: "b" },
          { checked: true, value: "c" },
        ],
        name: "tools",
        type: "checkbox",
      },
      valueOf,
    ),
  ).toEqual(["a", "c"]);
});
