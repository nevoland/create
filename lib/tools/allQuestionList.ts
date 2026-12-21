import type { Question } from "../types.ts";
import { sectionEntryList } from "./sectionEntryList.ts";

/**
 * Returns every question, child questions included, in the order they're answered: each one's child questions right after it.
 */
export function allQuestionList(questionList: readonly Question[]): Question[] {
  return questionList.flatMap((question) => [
    question,
    ...sectionEntryList(question, undefined).flatMap(({ section }) =>
      allQuestionList(section.questions ?? []),
    ),
  ]);
}
