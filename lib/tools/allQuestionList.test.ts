import { expect, test } from "vitest";

import { TEMPLATE_MANIFEST } from "../../test/templateFileMap.ts";
import { allQuestionList } from "./allQuestionList.ts";

test("lists every question, each one's child questions right after it", () => {
  expect(
    allQuestionList(TEMPLATE_MANIFEST.questions).map(({ name }) => name),
  ).toEqual(["name", "title", "owner", "client", "server", "template"]);
});

test("lists the child questions of the choices, whether selected or not", () => {
  expect(
    allQuestionList([
      {
        choices: [
          {
            true: { questions: [{ name: "library", type: "input" }] },
            value: "a",
          },
          {
            false: { questions: [{ name: "application", type: "input" }] },
            value: "b",
          },
        ],
        name: "kind",
        type: "select",
      },
    ]).map(({ name }) => name),
  ).toEqual(["kind", "library", "application"]);
});
