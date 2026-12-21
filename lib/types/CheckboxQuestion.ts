import type { CheckboxChoice } from "./CheckboxChoice.ts";
import type { QuestionBase } from "./QuestionBase.ts";

/**
 * A question answered with any number of its choices, asked with the `checkbox` prompt.
 */
export interface CheckboxQuestion extends QuestionBase {
  /**
   * The choices, whose `checked` ones make the default answer.
   */
  choices: CheckboxChoice[];
  /**
   * Moves from the last choice to the first one, and back, as the prompt does by default.
   */
  loop?: boolean;
  /**
   * Number of choices shown at once.
   */
  pageSize?: number;
  /**
   * Refuses an answer without any choice.
   */
  required?: boolean;
  /**
   * Keys that select every choice, or invert the selection, `a` and `i` by default, or `null` to turn the shortcut off.
   */
  shortcuts?: {
    all?: string | null;
    invert?: string | null;
  };
  type: "checkbox";
}
