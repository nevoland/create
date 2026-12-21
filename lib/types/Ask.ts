import type { Answer } from "./Answer.ts";
import type { Question } from "./Question.ts";

/**
 * Asks a question in the terminal, with its default answer.
 */
export type Ask = (
  question: Question,
  defaultAnswer: Answer,
) => Promise<Answer>;
