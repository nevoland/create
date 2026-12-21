import { checkbox, confirm, input, select } from "@inquirer/prompts";

import type { Answer, Choice, PromptContext, Question } from "../types.ts";

/**
 * Returns the options of a choice for its prompt, without its sections.
 */
function choiceOption<Value extends Choice>({
  false: _whenFalse,
  true: _whenTrue,
  ...option
}: Value): Omit<Value, "false" | "true"> {
  return option;
}

/**
 * Asks a question with the prompt of `@inquirer/prompts` that its type names, the streams of `context` replacing the terminal's when given. The prompt gets the options of the question, apart from its name, type and sections, with `defaultAnswer` as its default, or as its checked choices for a checkbox question, and `pattern` turned into a regular expression.
 */
export function askQuestion(
  question: Question,
  defaultAnswer: Answer,
  context?: PromptContext,
): Promise<Answer> {
  const message = question.message ?? question.name;
  switch (question.type) {
    case "checkbox":
      return checkbox(
        {
          choices: question.choices.map((choice) => ({
            ...choiceOption(choice),
            checked:
              Array.isArray(defaultAnswer) &&
              defaultAnswer.includes(choice.value),
          })),
          loop: question.loop,
          message,
          pageSize: question.pageSize,
          required: question.required,
          shortcuts: question.shortcuts,
        },
        context,
      );
    case "confirm":
      return confirm({ default: defaultAnswer !== false, message }, context);
    case "input":
      return input(
        {
          default:
            typeof defaultAnswer === "string" && defaultAnswer !== ""
              ? defaultAnswer
              : undefined,
          message,
          pattern:
            question.pattern === undefined
              ? undefined
              : new RegExp(question.pattern),
          patternError: question.patternError,
          prefill: question.prefill,
          required: question.required,
        },
        context,
      );
    case "select":
      return select(
        {
          choices: question.choices.map(choiceOption),
          default:
            typeof defaultAnswer === "string" && defaultAnswer !== ""
              ? defaultAnswer
              : undefined,
          loop: question.loop,
          message,
          pageSize: question.pageSize,
        },
        context,
      );
    default:
      return question satisfies never;
  }
}
