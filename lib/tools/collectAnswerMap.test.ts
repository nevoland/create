import { expect, test } from "vitest";

import { createRecordingReporter } from "../../test/createRecordingReporter.ts";
import { createScriptedAsk } from "../../test/createScriptedAsk.ts";
import { TEMPLATE_MANIFEST } from "../../test/templateFileMap.ts";
import type { Question } from "../types.ts";
import { collectAnswerMap } from "./collectAnswerMap.ts";

const CONTEXT_MAP: Readonly<Record<string, string>> = { folder: "my-lib" };

function contextValue(name: string): string | undefined {
  return CONTEXT_MAP[name];
}

test("asks the questions in order, each one's child questions right after it, with their default", async () => {
  const { reporter } = createRecordingReporter();
  const { ask, askedList } = createScriptedAsk([
    "lib",
    undefined,
    "owner",
    true,
    true,
  ]);
  expect(
    await collectAnswerMap(TEMPLATE_MANIFEST.questions, {
      ask,
      contextValue,
      flagMap: {},
      reporter,
    }),
  ).toEqual({
    client: true,
    name: "lib",
    owner: "owner",
    server: true,
    template: false,
    title: "lib",
  });
  expect(
    askedList.map(({ defaultAnswer, question }) => [
      question.name,
      defaultAnswer,
    ]),
  ).toEqual([
    ["name", "my-lib"],
    ["title", "lib"],
    ["owner", "nevoland"],
    ["client", true],
    ["server", false],
  ]);
});

test("answers the child questions of an unselected section without asking them, and warns about their flags", async () => {
  const { lineList, reporter } = createRecordingReporter();
  const { ask, askedList } = createScriptedAsk([]);
  expect(
    await collectAnswerMap(
      [
        {
          false: {
            questions: [
              { name: "server", type: "confirm" },
              { default: "{{folder}}", name: "folder", type: "input" },
              { choices: [{ value: "a" }], name: "kind", type: "select" },
              {
                choices: [{ checked: true, value: "a" }],
                name: "tools",
                type: "checkbox",
              },
            ],
          },
          message: "Client?",
          name: "client",
          type: "confirm",
        },
      ],
      {
        ask,
        contextValue,
        flagMap: { client: true, server: true },
        reporter,
      },
    ),
  ).toEqual({
    client: true,
    folder: "my-lib",
    kind: "",
    server: false,
    tools: [],
  });
  expect(askedList).toEqual([]);
  expect(lineList).toEqual([
    "warn: --server is ignored: its question doesn't apply with these answers.",
  ]);
});

test("takes the answers of the flags, values separated by commas for a checkbox question, once checked", async () => {
  const { reporter } = createRecordingReporter();
  const questionList: Question[] = [
    {
      choices: [{ value: "a" }, { value: "b" }],
      message: "Tools?",
      name: "tools",
      type: "checkbox",
    },
    ...TEMPLATE_MANIFEST.questions,
  ];
  expect(
    await collectAnswerMap(questionList, {
      contextValue,
      flagMap: { tools: " a, b ,", yes: true },
      reporter,
      yes: true,
    }),
  ).toMatchObject({ name: "my-lib", tools: ["a", "b"] });
  await expect(
    collectAnswerMap(questionList, {
      contextValue,
      flagMap: { name: "My lib" },
      reporter,
      yes: true,
    }),
  ).rejects.toThrow("--name: Lower case letters, digits and dashes only");
  await expect(
    collectAnswerMap(questionList, {
      contextValue,
      flagMap: { tools: "c" },
      reporter,
      yes: true,
    }),
  ).rejects.toThrow('--tools: "c" is none of "a", "b".');
});

test("takes the answers of the file of --answers for the questions with a message that no flag answers", async () => {
  const { lineList, reporter } = createRecordingReporter();
  const { ask, askedList } = createScriptedAsk(["Asked"]);
  expect(
    await collectAnswerMap(TEMPLATE_MANIFEST.questions, {
      ask,
      contextValue,
      fileAnswerMap: {
        client: false,
        name: "from-file",
        owner: "file-owner",
        server: true,
        template: true,
      },
      flagMap: { owner: "flag-owner" },
      reporter,
    }),
  ).toEqual({
    client: false,
    name: "from-file",
    owner: "flag-owner",
    server: false,
    template: false,
    title: "Asked",
  });
  expect(askedList.map(({ question }) => question.name)).toEqual(["title"]);
  expect(lineList).toEqual([]);
});

test("rejects the answers of the file of --answers that don't fit their question, and warns about those that no question takes", async () => {
  const { lineList, reporter } = createRecordingReporter();
  await expect(
    collectAnswerMap(TEMPLATE_MANIFEST.questions, {
      contextValue,
      fileAnswerMap: { name: "My lib" },
      flagMap: {},
      reporter,
      yes: true,
    }),
  ).rejects.toThrow(
    '--answers: the answer of "name" doesn\'t fit: Lower case letters, digits and dashes only',
  );
  await expect(
    collectAnswerMap(TEMPLATE_MANIFEST.questions, {
      contextValue,
      fileAnswerMap: { client: "yes" },
      flagMap: {},
      reporter,
      yes: true,
    }),
  ).rejects.toThrow(
    '--answers: the answer of "client" doesn\'t fit: Expects yes or no.',
  );
  expect(lineList).toEqual([]);
  expect(
    await collectAnswerMap(TEMPLATE_MANIFEST.questions, {
      contextValue,
      fileAnswerMap: { fancy: true, name: "lib" },
      flagMap: {},
      reporter,
      yes: true,
    }),
  ).toMatchObject({ name: "lib" });
  await collectAnswerMap(TEMPLATE_MANIFEST.questions, {
    contextValue,
    fileAnswerMap: { fancy: true, kind: "a" },
    flagMap: {},
    reporter,
    yes: true,
  });
  expect(lineList).toEqual([
    'warn: --answers: "fancy" is ignored: the template has no such question.',
    'warn: --answers: "fancy", "kind" are ignored: the template has no such questions.',
  ]);
});

test("takes the default answers with yes, unless one doesn't fit", async () => {
  const { reporter } = createRecordingReporter();
  expect(
    await collectAnswerMap(TEMPLATE_MANIFEST.questions, {
      contextValue,
      flagMap: {},
      reporter,
      yes: true,
    }),
  ).toEqual({
    client: true,
    name: "my-lib",
    owner: "nevoland",
    server: false,
    template: false,
    title: "my-lib",
  });
  await expect(
    collectAnswerMap(TEMPLATE_MANIFEST.questions, {
      contextValue: () => undefined,
      flagMap: {},
      reporter,
      yes: true,
    }),
  ).rejects.toThrow(
    '"Name of the project?" has no default answer that fits (You must provide a value): pass --name.',
  );
});

test("requires a terminal for the questions that no flag answers, unless they have no message", async () => {
  const { reporter } = createRecordingReporter();
  await expect(
    collectAnswerMap(TEMPLATE_MANIFEST.questions, {
      contextValue,
      flagMap: {},
      reporter,
    }),
  ).rejects.toThrow(
    'No terminal to ask "Name of the project?": pass --name, or --yes to take the default answers.',
  );
  expect(
    await collectAnswerMap(TEMPLATE_MANIFEST.questions, {
      contextValue,
      flagMap: { client: false, name: "lib", owner: "me", title: "Lib" },
      reporter,
    }),
  ).toEqual({
    client: false,
    name: "lib",
    owner: "me",
    server: false,
    template: false,
    title: "Lib",
  });
});
