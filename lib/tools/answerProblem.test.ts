import { expect, test } from "vitest";

import type { Question } from "../types.ts";
import { answerProblem } from "./answerProblem.ts";

const CHOICE_LIST = [
  { value: "a" },
  { value: "b" },
  { disabled: "Not yet", value: "c" },
];

test("refuses an input answer as its prompt does", () => {
  const question: Question = {
    name: "name",
    pattern: "^[a-z]+$",
    patternError: "Lower case letters only",
    required: true,
    type: "input",
  };
  expect(answerProblem(question, "name")).toBeUndefined();
  expect(answerProblem(question, "")).toBe("You must provide a value");
  expect(answerProblem(question, "Name")).toBe("Lower case letters only");
  expect(
    answerProblem({ name: "name", pattern: "^[a-z]+$", type: "input" }, "1"),
  ).toBe("Invalid input");
  expect(answerProblem({ name: "name", type: "input" }, "")).toBeUndefined();
  expect(answerProblem(question, true)).toBe("Expects text.");
});

test("refuses an answer of a confirm question that isn't yes or no", () => {
  const question: Question = { name: "client", type: "confirm" };
  expect(answerProblem(question, false)).toBeUndefined();
  expect(answerProblem(question, "yes")).toBe("Expects yes or no.");
});

test("refuses a select answer that isn't one of its choices that are enabled", () => {
  const question: Question = {
    choices: CHOICE_LIST,
    name: "kind",
    type: "select",
  };
  expect(answerProblem(question, "b")).toBeUndefined();
  expect(answerProblem(question, "c")).toBe('"c" is none of "a", "b".');
  expect(answerProblem(question, ["a"])).toBe("Expects one of the choices.");
});

test("refuses a checkbox answer as its prompt does", () => {
  const question: Question = {
    choices: CHOICE_LIST,
    name: "tools",
    required: true,
    type: "checkbox",
  };
  expect(answerProblem(question, ["a", "b"])).toBeUndefined();
  expect(answerProblem(question, ["a", "d"])).toBe('"d" is none of "a", "b".');
  expect(answerProblem(question, [])).toBe(
    "At least one choice must be selected",
  );
  expect(
    answerProblem(
      { choices: CHOICE_LIST, name: "tools", type: "checkbox" },
      [],
    ),
  ).toBeUndefined();
  expect(answerProblem(question, "a")).toBe("Expects a list of choices.");
});
