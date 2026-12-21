import type { Choice } from "./Choice.ts";
import type { QuestionBase } from "./QuestionBase.ts";

/**
 * A question answered with one of its choices, asked with the `select` prompt. The value of the selected choice replaces each `{{name}}` placeholder of the files, and of the defaults of the questions after it.
 */
export interface SelectQuestion extends QuestionBase {
  choices: Choice[];
  /**
   * Value of the choice selected at first, the first choice that isn't disabled when missing.
   */
  default?: string;
  /**
   * Moves from the last choice to the first one, and back, as the prompt does by default.
   */
  loop?: boolean;
  /**
   * Number of choices shown at once.
   */
  pageSize?: number;
  type: "select";
}
