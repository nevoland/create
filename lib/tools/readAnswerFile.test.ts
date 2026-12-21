import { expect, test } from "vitest";

import { createTempDirectory } from "../../test/createTempDirectory.ts";
import { readAnswerFile } from "./readAnswerFile.ts";

test("returns the answers of a file in the format of .github/foundation.json, relative to the folder", async () => {
  const cwd = await createTempDirectory({
    "my-lib/.github/foundation.json": {
      answers: { client: false, name: "my-lib", tools: ["a", "b"] },
    },
  });
  expect(await readAnswerFile("my-lib/.github/foundation.json", cwd)).toEqual({
    client: false,
    name: "my-lib",
    tools: ["a", "b"],
  });
});

test("rejects a file that can't be read, isn't valid JSON, or doesn't hold answers", async () => {
  const cwd = await createTempDirectory({
    "answer-list.json": { answers: ["my-lib"] },
    "empty.json": {},
    "invalid.json": "{",
    "list.json": ["my-lib"],
    "mixed.json": { answers: { tools: ["a", 1] } },
    "number.json": { answers: { count: 1 } },
  });
  const cases: [string, string][] = [
    ["missing.json", "--answers: missing.json can't be read (ENOENT"],
    ["invalid.json", "--answers: invalid.json isn't valid JSON: "],
    [
      "empty.json",
      '--answers: empty.json has no "answers" object, as in .github/foundation.json.',
    ],
    [
      "list.json",
      '--answers: list.json has no "answers" object, as in .github/foundation.json.',
    ],
    [
      "answer-list.json",
      '--answers: answer-list.json has no "answers" object, as in .github/foundation.json.',
    ],
    [
      "number.json",
      '--answers: the answer of "count" in number.json is neither yes or no, text, nor a list of texts.',
    ],
    [
      "mixed.json",
      '--answers: the answer of "tools" in mixed.json is neither yes or no, text, nor a list of texts.',
    ],
  ];
  await Promise.all(
    cases.map(async ([path, message]) => {
      await expect(readAnswerFile(path, cwd)).rejects.toThrow(message);
    }),
  );
});
