import type { CheckboxQuestion } from "./CheckboxQuestion.ts";
import type { ConfirmQuestion } from "./ConfirmQuestion.ts";
import type { InputQuestion } from "./InputQuestion.ts";
import type { SelectQuestion } from "./SelectQuestion.ts";

/**
 * A question of the template, in the format of Inquirer's question objects: `type` names the prompt of `@inquirer/prompts` that asks it, `name` identifies its answer, and the other keys are options of that prompt, apart from the sections of the answers.
 */
export type Question =
  | CheckboxQuestion
  | ConfirmQuestion
  | InputQuestion
  | SelectQuestion;
