import type { AnswerMap } from "./AnswerMap.ts";
import type { Ask } from "./Ask.ts";
import type { Reporter } from "./Reporter.ts";

/**
 * Where the answers to the questions come from.
 */
export interface AnswerSource {
  /**
   * Asks a question in the terminal. Without it, a question that no flag answers is an error, unless `yes` is set.
   */
  ask?: Ask;
  /**
   * Value of a placeholder that isn't the answer of a question, such as `folder`, or `undefined` when it has none.
   */
  contextValue: (name: string) => string | undefined;
  /**
   * Answers of the file given with `--answers`, keyed by question name, for the questions with a message that no flag answers.
   */
  fileAnswerMap?: Readonly<AnswerMap>;
  /**
   * Answers given as flags, keyed by question name: text for input and select questions, values separated by commas for checkbox questions, and yes or no for confirm questions.
   */
  flagMap: Readonly<Record<string, boolean | string | undefined>>;
  reporter: Reporter;
  /**
   * Takes the default answer of each question that no flag answers, rather than asking it.
   */
  yes?: boolean;
}
