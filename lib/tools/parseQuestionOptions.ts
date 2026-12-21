import { parseArgs } from "node:util";

import { OPTION_MAP } from "../constants.ts";
import type { Question, QuestionOptions } from "../types.ts";
import { allQuestionList } from "./allQuestionList.ts";

/**
 * Returns the options of `optionList`, the arguments after the folder, once the questions of the template are known: each question with a message has a flag, `--<name>` and `--no-<name>` for a confirm question, and `--<name> <value>` for the others, with the values separated by commas for a checkbox question, and `--answers <file>` gives a file of answers. Throws the error of `parseArgs` for an unknown option or a missing value.
 */
export function parseQuestionOptions(
  optionList: readonly string[],
  questionList: readonly Question[],
): QuestionOptions {
  const askedList = allQuestionList(questionList).filter(
    ({ message }) => message !== undefined,
  );
  const { values } = parseArgs({
    allowNegative: true,
    args: [...optionList],
    options: {
      ...OPTION_MAP,
      ...Object.fromEntries(
        askedList.map(({ name, type }) => [
          name,
          { type: type === "confirm" ? "boolean" : "string" } as const,
        ]),
      ),
    },
    strict: true,
  });
  const valueMap: Readonly<Record<string, boolean | string | undefined>> =
    values;
  return {
    answers:
      typeof valueMap.answers === "string" ? valueMap.answers : undefined,
    commit: valueMap.commit !== false,
    flagMap: Object.fromEntries(
      askedList.map(({ name }) => [name, valueMap[name]]),
    ),
    yes: valueMap.yes === true,
  };
}
