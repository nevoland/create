import type { AnswerMap, Question, Section } from "../types.ts";
import { sectionEntryList } from "./sectionEntryList.ts";

/**
 * Returns the sections that the answers select, in the order they apply: the questions' order, with the sections of child questions before their parent's. Child questions count even under a section that isn't selected, since their answers then select their own sections, such as the `false` section of a confirm question that wasn't asked.
 */
export function selectedSectionList(
  questionList: readonly Question[],
  answerMap: Readonly<AnswerMap>,
): Section[] {
  return questionList.flatMap((question) =>
    sectionEntryList(question, answerMap[question.name]).flatMap(
      ({ section, selected }) => [
        ...selectedSectionList(section.questions ?? [], answerMap),
        ...(selected ? [section] : []),
      ],
    ),
  );
}
