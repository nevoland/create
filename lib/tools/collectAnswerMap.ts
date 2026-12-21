import type { Answer, AnswerMap, AnswerSource, Question } from "../types.ts";
import { allQuestionList } from "./allQuestionList.ts";
import { answerProblem } from "./answerProblem.ts";
import { defaultAnswer } from "./defaultAnswer.ts";
import { sectionEntryList } from "./sectionEntryList.ts";

/**
 * Returns the answer of a question under a section that isn't selected, which isn't asked.
 */
function unreachedAnswer(
  question: Question,
  valueOf: (name: string) => string | undefined,
): Answer {
  switch (question.type) {
    case "checkbox":
      return [];
    case "confirm":
      return false;
    case "input":
      return defaultAnswer(question, valueOf);
    case "select":
      return "";
    default:
      return question satisfies never;
  }
}

function answerFromFlag(question: Question, flag: boolean | string): Answer {
  return question.type === "checkbox" && typeof flag === "string"
    ? flag
        .split(",")
        .map((value) => value.trim())
        .filter((value) => value !== "")
    : flag;
}

async function answerOf(
  question: Question,
  answerMap: Readonly<AnswerMap>,
  reached: boolean,
  source: AnswerSource,
): Promise<Answer> {
  const valueOf = (name: string) => {
    const answer = answerMap[name];
    return typeof answer === "string" ? answer : source.contextValue(name);
  };
  const flag = source.flagMap[question.name];
  if (!reached) {
    if (flag !== undefined) {
      source.reporter.warn(
        `--${question.name} is ignored: its question doesn't apply with these answers.`,
      );
    }
    return unreachedAnswer(question, valueOf);
  }
  if (flag !== undefined) {
    const answer = answerFromFlag(question, flag);
    const problem = answerProblem(question, answer);
    if (problem !== undefined) {
      throw new Error(`--${question.name}: ${problem}`);
    }
    return answer;
  }
  const fileAnswer =
    question.message === undefined
      ? undefined
      : source.fileAnswerMap?.[question.name];
  if (fileAnswer !== undefined) {
    const problem = answerProblem(question, fileAnswer);
    if (problem !== undefined) {
      throw new Error(
        `--answers: the answer of "${question.name}" doesn't fit: ${problem}`,
      );
    }
    return fileAnswer;
  }
  const answer = defaultAnswer(question, valueOf);
  if (question.message === undefined) {
    return answer;
  }
  if (source.yes === true) {
    const problem = answerProblem(question, answer);
    if (problem !== undefined) {
      throw new Error(
        `"${question.message}" has no default answer that fits (${problem}): pass --${question.name}.`,
      );
    }
    return answer;
  }
  if (source.ask === undefined) {
    throw new Error(
      `No terminal to ask "${question.message}": pass --${question.name}, or --yes to take the default answers.`,
    );
  }
  return source.ask(question, answer);
}

function answerQuestionList(
  questionList: readonly Question[],
  answerMap: Readonly<AnswerMap>,
  reached: boolean,
  source: AnswerSource,
): Promise<AnswerMap> {
  return questionList.reduce<Promise<AnswerMap>>(async (previous, question) => {
    const answeredMap = await previous;
    const answer = await answerOf(question, answeredMap, reached, source);
    return sectionEntryList(question, answer).reduce<Promise<AnswerMap>>(
      async (sectionPrevious, { section, selected }) =>
        answerQuestionList(
          section.questions ?? [],
          await sectionPrevious,
          reached && selected,
          source,
        ),
      Promise.resolve({ ...answeredMap, [question.name]: answer }),
    );
  }, Promise.resolve(answerMap));
}

/**
 * Answers the questions in order, each one's child questions right after it, and returns the answers keyed by question name. A question takes the answer of its flag, or else, when it has a `message`, the one of the file of `--answers`, or else its default when it has no `message` or with `yes`, or else the one given to `ask`. A child question under a section that its parent's answer doesn't select isn't asked, and its flag is ignored, with a warning, as is its answer in the file, without one: a confirm question gets no, a select or checkbox question no choice, and an input question its default. The answers of the file that no question takes are ignored with a warning.
 */
export function collectAnswerMap(
  questionList: readonly Question[],
  source: AnswerSource,
): Promise<AnswerMap> {
  const nameList = allQuestionList(questionList).map(({ name }) => name);
  const unknownList = Object.keys(source.fileAnswerMap ?? {}).filter(
    (name) => !nameList.includes(name),
  );
  if (unknownList.length > 0) {
    const single = unknownList.length === 1;
    source.reporter.warn(
      `--answers: ${unknownList.map((name) => `"${name}"`).join(", ")} ${single ? "is" : "are"} ignored: the template has no such ${single ? "question" : "questions"}.`,
    );
  }
  return answerQuestionList(questionList, {}, true, source);
}
