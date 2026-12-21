import type { QuestionBase } from "./QuestionBase.ts";
import type { Section } from "./Section.ts";

/**
 * A yes or no question, asked with the `confirm` prompt. Its answer selects its `true` or `false` section, and keeps or removes the regions of the files between `part:name` markers.
 */
export interface ConfirmQuestion extends QuestionBase {
  /**
   * Default answer, `true` when missing, as in Inquirer.
   */
  default?: boolean;
  /**
   * What the project gets when the answer is no.
   */
  false?: Section;
  /**
   * What the project gets when the answer is yes.
   */
  true?: Section;
  type: "confirm";
}
