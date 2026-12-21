import type { QuestionBase } from "./QuestionBase.ts";

/**
 * A question answered with text, asked with the `input` prompt. Its answer replaces each `{{name}}` placeholder of the files, and of the defaults of the questions after it.
 */
export interface InputQuestion extends QuestionBase {
  /**
   * Default answer, which may hold placeholders: `{{name}}` for the answer of an earlier input or select question, or one of the values that `create` finds itself: `{{folder}}`, the name of the project's folder, `{{origin.owner}}` and `{{origin.name}}`, the owner and name of the repository of the `origin` remote, `{{git.author}}`, the name and email address of Git's configuration, and `{{github.description}}`, the description of the repository on GitHub. A list gives fallbacks: the first one whose placeholders all have a value wins, and the default is empty when none does.
   */
  default?: string | string[];
  /**
   * Regular expression that the answer must match, such as `^[a-z0-9-]+$`.
   */
  pattern?: string;
  /**
   * Message shown when the answer doesn't match `pattern`.
   */
  patternError?: string;
  /**
   * How the prompt offers the default: `tab` fills it in when Tab is pressed, and `editable` fills it in at once, ready to edit.
   */
  prefill?: "editable" | "tab";
  /**
   * Refuses an empty answer.
   */
  required?: boolean;
  type: "input";
}
