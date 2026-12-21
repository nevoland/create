import type { Answer, Question, SectionEntry } from "../types.ts";

/**
 * Returns the sections of a question, each with whether `answer` selects it: the `true` or `false` section of a confirm question, and those of each choice of a select or checkbox question, `true` when the answer selects the choice and `false` otherwise.
 */
export function sectionEntryList(
  question: Question,
  answer: Answer | undefined,
): SectionEntry[] {
  const entryList =
    question.type === "confirm"
      ? [
          { section: question.true, selected: answer === true },
          { section: question.false, selected: answer === false },
        ]
      : question.type === "input"
        ? []
        : question.choices.flatMap((choice) => {
            const chosen = Array.isArray(answer)
              ? answer.includes(choice.value)
              : answer === choice.value;
            return [
              { section: choice.true, selected: chosen },
              { section: choice.false, selected: !chosen },
            ];
          });
  return entryList.filter(
    (entry): entry is SectionEntry => entry.section !== undefined,
  );
}
