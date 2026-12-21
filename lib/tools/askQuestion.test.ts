import { PassThrough } from "node:stream";
import { setTimeout as delay } from "node:timers/promises";

import { expect, test } from "vitest";

import type { Answer, Question } from "../types.ts";
import { askQuestion } from "./askQuestion.ts";

const ENTER = "\r";
const DOWN = "\u001B[B";
const SPACE = " ";

/**
 * Asks a question with its prompt, typing each key of `keyList` in turn, and returns its answer and what the prompt showed.
 */
async function typeAnswer(
  question: Question,
  defaultAnswer: Answer,
  keyList: readonly string[],
): Promise<{ answer: Answer; screen: string }> {
  const input = new PassThrough();
  const output = new PassThrough();
  const chunkList: string[] = [];
  output.on("data", (chunk: Buffer) => {
    chunkList.push(chunk.toString());
  });
  const answerPromise = askQuestion(question, defaultAnswer, {
    input,
    output,
  });
  await keyList.reduce(async (previous, key) => {
    await previous;
    await delay(20);
    input.write(key);
  }, Promise.resolve());
  const answer = await answerPromise;
  return { answer, screen: chunkList.join("") };
}

test("asks an input question with its default, and refuses what its pattern doesn't match", async () => {
  const question: Question = {
    message: "Name of the project?",
    name: "name",
    pattern: "^[a-z-]+$",
    patternError: "Lower case letters and dashes only",
    type: "input",
  };
  expect((await typeAnswer(question, "my-lib", [ENTER])).answer).toBe("my-lib");
  const { answer, screen } = await typeAnswer(question, "", [
    "Lib",
    ENTER,
    "\u007F\u007F\u007Fother-lib",
    ENTER,
  ]);
  expect(answer).toBe("other-lib");
  expect(screen).toContain("Lower case letters and dashes only");
});

test("asks a confirm question with its default", async () => {
  const question: Question = {
    message: "Does it have a client?",
    name: "client",
    type: "confirm",
  };
  expect((await typeAnswer(question, false, [ENTER])).answer).toBe(false);
  expect((await typeAnswer(question, false, ["y", ENTER])).answer).toBe(true);
});

test("asks a select question with its default, without the sections of the choices", async () => {
  const question: Question = {
    choices: [
      { name: "Library", true: { remove: ["src/"] }, value: "library" },
      { name: "Application", value: "application" },
    ],
    message: "Kind of project?",
    name: "kind",
    type: "select",
  };
  expect((await typeAnswer(question, "application", [ENTER])).answer).toBe(
    "application",
  );
  expect((await typeAnswer(question, "", [DOWN, ENTER])).answer).toBe(
    "application",
  );
});

test("asks a checkbox question with the choices of its default checked", async () => {
  const question: Question = {
    choices: [{ value: "a" }, { value: "b" }, { value: "c" }],
    message: "Tools?",
    name: "tools",
    type: "checkbox",
  };
  expect((await typeAnswer(question, ["b"], [ENTER])).answer).toEqual(["b"]);
  expect(
    (await typeAnswer(question, ["b"], [SPACE, DOWN, SPACE, ENTER])).answer,
  ).toEqual(["a"]);
});
