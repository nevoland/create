import { PLACEHOLDER_PATTERN } from "../constants.ts";
import type { Answer, Question } from "../types.ts";

/**
 * Returns `text` with its placeholders filled, or `undefined` when one of them has no value.
 */
function filledDefault(
  text: string,
  valueOf: (name: string) => string | undefined,
): string | undefined {
  const missing = [...text.matchAll(PLACEHOLDER_PATTERN)].some(([, name]) => {
    const value = name === undefined ? undefined : valueOf(name);
    return value === undefined || value === "";
  });
  return missing
    ? undefined
    : text.replace(
        PLACEHOLDER_PATTERN,
        (_, name: string) => valueOf(name) ?? "",
      );
}

/**
 * Returns the default answer of a question. For an input question, it's the first of its defaults whose placeholders all have a value from `valueOf`, which gives the answers of earlier questions and the values that `create` finds, or else empty. A confirm question defaults to yes, a select question to its first choice that isn't disabled, and a checkbox question to its checked choices.
 */
export function defaultAnswer(
  question: Question,
  valueOf: (name: string) => string | undefined,
): Answer {
  switch (question.type) {
    case "checkbox":
      return question.choices
        .filter(({ checked }) => checked === true)
        .map(({ value }) => value);
    case "confirm":
      return question.default !== false;
    case "input":
      return (
        [question.default ?? []]
          .flat()
          .map((text) => filledDefault(text, valueOf))
          .find((value) => value !== undefined) ?? ""
      );
    case "select":
      return (
        question.default ??
        question.choices.find(({ disabled }) => !disabled)?.value ??
        ""
      );
    default:
      return question satisfies never;
  }
}
