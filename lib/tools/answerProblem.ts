import type { Answer, Choice, Question } from "../types.ts";

function enabledValueList(choiceList: readonly Choice[]): string[] {
  return choiceList
    .filter(({ disabled }) => !disabled)
    .map(({ value }) => value);
}

function unknownChoiceProblem(
  value: string,
  choiceList: readonly Choice[],
): string {
  return `"${value}" is none of ${enabledValueList(choiceList)
    .map((item) => `"${item}"`)
    .join(", ")}.`;
}

/**
 * Returns why `answer` doesn't fit `question`, in the words of its prompt when the prompt would refuse it too, or `undefined` when it fits.
 */
export function answerProblem(
  question: Question,
  answer: Answer,
): string | undefined {
  switch (question.type) {
    case "checkbox": {
      if (!Array.isArray(answer)) {
        return "Expects a list of choices.";
      }
      const enabledList = enabledValueList(question.choices);
      const unknown = answer.find((value) => !enabledList.includes(value));
      if (unknown !== undefined) {
        return unknownChoiceProblem(unknown, question.choices);
      }
      return question.required === true && answer.length === 0
        ? "At least one choice must be selected"
        : undefined;
    }
    case "confirm":
      return typeof answer === "boolean" ? undefined : "Expects yes or no.";
    case "input":
      if (typeof answer !== "string") {
        return "Expects text.";
      }
      if (question.required === true && answer === "") {
        return "You must provide a value";
      }
      return question.pattern !== undefined &&
        answer.search(new RegExp(question.pattern)) === -1
        ? (question.patternError ?? "Invalid input")
        : undefined;
    case "select":
      if (typeof answer !== "string") {
        return "Expects one of the choices.";
      }
      return enabledValueList(question.choices).includes(answer)
        ? undefined
        : unknownChoiceProblem(answer, question.choices);
    default:
      return question satisfies never;
  }
}
