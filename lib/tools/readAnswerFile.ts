import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { ANSWER_FILE_PATH } from "../constants.ts";
import type { Answer, AnswerMap, JsonValue } from "../types.ts";
import { errorMessage } from "./errorMessage.ts";
import { isJsonObject } from "./isJsonObject.ts";

/**
 * Tells whether `value` can answer a question: yes or no, text, or a list of texts.
 */
function isAnswer(value: JsonValue): value is Answer {
  return (
    typeof value === "boolean" ||
    typeof value === "string" ||
    (Array.isArray(value) && value.every((item) => typeof item === "string"))
  );
}

/**
 * Returns the answers of the file at `path`, relative to `cwd`, in the format of `.github/foundation.json`: an object whose `answers` hold the answer of each question by name, yes or no, text, or a list of texts. Throws, naming `--answers`, when the file can't be read, isn't valid JSON or doesn't hold such answers. Whether each answer fits its question is checked when it's taken.
 */
export async function readAnswerFile(
  path: string,
  cwd: string,
): Promise<AnswerMap> {
  const text = await readFile(resolve(cwd, path), "utf8").catch(
    (error: unknown) => {
      throw new Error(
        `--answers: ${path} can't be read (${errorMessage(error)}).`,
        { cause: error },
      );
    },
  );
  const value = (() => {
    try {
      return JSON.parse(text) as JsonValue;
    } catch (error) {
      throw new Error(
        `--answers: ${path} isn't valid JSON: ${errorMessage(error)}`,
        { cause: error },
      );
    }
  })();
  const answers = isJsonObject(value) ? value.answers : undefined;
  if (!isJsonObject(answers)) {
    throw new Error(
      `--answers: ${path} has no "answers" object, as in ${ANSWER_FILE_PATH}.`,
    );
  }
  const invalid = Object.entries(answers).find(
    ([, answer]) => !isAnswer(answer),
  );
  if (invalid !== undefined) {
    throw new Error(
      `--answers: the answer of "${invalid[0]}" in ${path} is neither yes or no, text, nor a list of texts.`,
    );
  }
  return answers as AnswerMap;
}
