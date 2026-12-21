import type { Answer, Ask, Question } from "../lib/types.ts";

export interface AskedQuestion {
  defaultAnswer: Answer;
  question: Question;
}

/**
 * Returns an `ask` function that gives the answers of `answerList`, in order, or the default answer for `undefined`, and records the questions it gets. Throws when it gets more questions than answers.
 */
export function createScriptedAsk(
  answerList: readonly (Answer | undefined)[],
): {
  ask: Ask;
  askedList: AskedQuestion[];
} {
  const askedList: AskedQuestion[] = [];
  return {
    ask(question, defaultAnswer) {
      askedList.push({ defaultAnswer, question });
      if (askedList.length > answerList.length) {
        return Promise.reject(
          new Error(
            `Unexpected question: ${question.message ?? question.name}`,
          ),
        );
      }
      return Promise.resolve(answerList[askedList.length - 1] ?? defaultAnswer);
    },
    askedList,
  };
}
