import { expect, test } from "vitest";

import { TEMPLATE_MANIFEST } from "../../test/templateFileMap.ts";
import { parseQuestionOptions } from "./parseQuestionOptions.ts";

test("reads the flags of the questions with a message, child questions included", () => {
  expect(
    parseQuestionOptions(
      [
        "--name",
        "my-lib",
        "--no-client",
        "--server",
        "-y",
        "--no-commit",
        "--answers",
        "answers.json",
      ],
      TEMPLATE_MANIFEST.questions,
    ),
  ).toEqual({
    answers: "answers.json",
    commit: false,
    flagMap: {
      client: false,
      name: "my-lib",
      owner: undefined,
      server: true,
      title: undefined,
    },
    yes: true,
  });
});

test("commits and asks by default", () => {
  expect(parseQuestionOptions([], TEMPLATE_MANIFEST.questions)).toMatchObject({
    commit: true,
    yes: false,
  });
});

test("rejects the options that no question with a message has, and other arguments", () => {
  const cases: [string[], string][] = [
    [["--template"], "ERR_PARSE_ARGS_UNKNOWN_OPTION"],
    [["--unknown"], "ERR_PARSE_ARGS_UNKNOWN_OPTION"],
    [["--name"], "ERR_PARSE_ARGS_INVALID_OPTION_VALUE"],
    [["my-lib"], "ERR_PARSE_ARGS_UNEXPECTED_POSITIONAL"],
  ];
  cases.forEach(([optionList, code]) => {
    expect(() =>
      parseQuestionOptions(optionList, TEMPLATE_MANIFEST.questions),
    ).toThrow(expect.objectContaining({ code }));
  });
});
