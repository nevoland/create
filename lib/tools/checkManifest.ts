import {
  CONTEXT_NAME_LIST,
  OPTION_MAP,
  PLACEHOLDER_PATTERN,
} from "../constants.ts";
import type { JsonObject, Manifest, Question } from "../types.ts";
import { allQuestionList } from "./allQuestionList.ts";
import { isJsonObject } from "./isJsonObject.ts";

type Check = (value: unknown) => boolean;

const NAME_PATTERN = /^[a-zA-Z][a-zA-Z0-9_-]*$/;

const isString: Check = (value) => typeof value === "string";
const isBoolean: Check = (value) => typeof value === "boolean";
const isCount: Check = (value) => Number.isInteger(value) && Number(value) > 0;
const isStringList: Check = (value) =>
  Array.isArray(value) && value.every(isString);
const isList: Check = (value) => Array.isArray(value) && value.length > 0;
const isPattern: Check = (value) => {
  try {
    new RegExp(String(value));
    return isString(value);
  } catch {
    return false;
  }
};
// A relative path inside the project, such as `src/server/`
const isPath: Check = (value) =>
  isString(value) &&
  !String(value).startsWith("/") &&
  !String(value)
    .split("/")
    .some((part) => part === ".." || part === ".");
const optional =
  (check: Check): Check =>
  (value) =>
    value === undefined || check(value);

const QUESTION_RULE_MAP: Readonly<Record<string, Check>> = {
  message: optional(isString),
  name: (value) => isString(value) && NAME_PATTERN.test(String(value)),
  type: isString,
};

const RULE_MAP_BY_TYPE: Readonly<
  Record<string, Readonly<Record<string, Check>>>
> = {
  checkbox: {
    ...QUESTION_RULE_MAP,
    choices: isList,
    loop: optional(isBoolean),
    pageSize: optional(isCount),
    required: optional(isBoolean),
    shortcuts: optional(
      (value) =>
        isJsonObject(value) &&
        Object.entries(value).every(
          ([key, item]) =>
            ["all", "invert"].includes(key) && (item == null || isString(item)),
        ),
    ),
  },
  confirm: {
    ...QUESTION_RULE_MAP,
    default: optional(isBoolean),
    false: optional(isJsonObject),
    true: optional(isJsonObject),
  },
  input: {
    ...QUESTION_RULE_MAP,
    default: optional((value) => isString(value) || isStringList(value)),
    pattern: optional(isPattern),
    patternError: optional(isString),
    prefill: optional((value) => value === "tab" || value === "editable"),
    required: optional(isBoolean),
  },
  select: {
    ...QUESTION_RULE_MAP,
    choices: isList,
    default: optional(isString),
    loop: optional(isBoolean),
    pageSize: optional(isCount),
  },
};

const CHOICE_RULE_MAP: Readonly<Record<string, Check>> = {
  description: optional(isString),
  disabled: optional((value) => isBoolean(value) || isString(value)),
  false: optional(isJsonObject),
  name: optional(isString),
  short: optional(isString),
  true: optional(isJsonObject),
  value: isString,
};

const CHECKBOX_CHOICE_RULE_MAP: Readonly<Record<string, Check>> = {
  ...CHOICE_RULE_MAP,
  checked: optional(isBoolean),
  checkedName: optional(isString),
};

const SECTION_RULE_MAP: Readonly<Record<string, Check>> = {
  commands: optional(isStringList),
  patch: optional(
    (value) => isJsonObject(value) && Object.values(value).every(isJsonObject),
  ),
  questions: optional(Array.isArray),
  remove: optional(
    (value) => Array.isArray(value) && value.every((item) => isPath(item)),
  ),
};

const MANIFEST_RULE_MAP: Readonly<Record<string, Check>> = {
  $schema: optional(isString),
  commands: optional(isStringList),
  questions: Array.isArray,
};

/**
 * Returns the problems of the keys of `object`: keys that `ruleMap` doesn't know, and values that its rule refuses, missing ones included.
 */
function keyProblemList(
  object: JsonObject,
  ruleMap: Readonly<Record<string, Check>>,
  where: string,
): string[] {
  return [
    ...Object.keys(object)
      .filter((key) => !Object.hasOwn(ruleMap, key))
      .map((key) => `${where} has an unknown "${key}" key.`),
    ...Object.entries(ruleMap)
      .filter(([key, check]) => !check(object[key]))
      .map(([key]) =>
        object[key] === undefined
          ? `${where} misses its "${key}" key.`
          : `${where} has an invalid "${key}": ${JSON.stringify(object[key])}.`,
      ),
  ];
}

function sectionProblemList(value: JsonObject, where: string): string[] {
  const problemList = keyProblemList(value, SECTION_RULE_MAP, where);
  return problemList.length > 0 || !Array.isArray(value.questions)
    ? problemList
    : value.questions.flatMap((question, index) =>
        questionProblemList(question, `${where}, question ${index + 1}`),
      );
}

function sectionListProblemList(value: JsonObject, where: string): string[] {
  return ["true", "false"].flatMap((key) => {
    const section = value[key];
    return isJsonObject(section)
      ? sectionProblemList(section, `${where}, section "${key}"`)
      : [];
  });
}

function questionProblemList(value: unknown, where: string): string[] {
  if (!isJsonObject(value)) {
    return [`${where} isn't an object.`];
  }
  const ruleMap = RULE_MAP_BY_TYPE[String(value.type)];
  if (ruleMap === undefined) {
    return [
      `${where} has an unknown type, ${JSON.stringify(value.type)}, rather than checkbox, confirm, input or select.`,
    ];
  }
  const label =
    typeof value.name === "string" ? `Question "${value.name}"` : where;
  const problemList = keyProblemList(value, ruleMap, label);
  if (problemList.length > 0) {
    return problemList;
  }
  const choiceRuleMap =
    value.type === "checkbox" ? CHECKBOX_CHOICE_RULE_MAP : CHOICE_RULE_MAP;
  return [
    ...(Array.isArray(value.choices) ? value.choices : []).flatMap(
      (choice, index) => {
        const choiceLabel = `${label}, choice ${index + 1}`;
        if (!isJsonObject(choice)) {
          return [`${choiceLabel} isn't an object.`];
        }
        const choiceProblemList = keyProblemList(
          choice,
          choiceRuleMap,
          choiceLabel,
        );
        return choiceProblemList.length > 0
          ? choiceProblemList
          : sectionListProblemList(choice, choiceLabel);
      },
    ),
    ...sectionListProblemList(value, label),
  ];
}

/**
 * Returns the problems that the structure of the manifest can't show: names that repeat or that `create` takes for its own options, defaults that refer to unknown or later answers, and choices that repeat or that a default doesn't find.
 */
function meaningProblemList(manifest: Manifest): string[] {
  const questionList = allQuestionList(manifest.questions);
  const nameList = questionList.map(({ name }) => name);
  return [
    ...[
      ...new Set(
        nameList.filter((name, index) => nameList.indexOf(name) !== index),
      ),
    ].map((name) => `Question "${name}" isn't the only one with its name.`),
    ...nameList
      .filter((name) => Object.hasOwn(OPTION_MAP, name))
      .map(
        (name) =>
          `Question "${name}" can't take the name of an option of create.`,
      ),
    ...nameList
      .filter((name) => name.startsWith("no-"))
      .map(
        (name) =>
          `Question "${name}" can't start with "no-", which negates a flag.`,
      ),
    ...questionList.flatMap((question, index) =>
      defaultProblemList(question, questionList.slice(0, index)),
    ),
  ];
}

function defaultProblemList(
  question: Question,
  earlierList: readonly Question[],
): string[] {
  const where = `Question "${question.name}"`;
  if (question.type === "input") {
    const knownList = [
      ...CONTEXT_NAME_LIST,
      ...earlierList
        .filter(({ type }) => type === "input" || type === "select")
        .map(({ name }) => name),
    ];
    return [
      ...new Set(
        [question.default ?? []]
          .flat()
          .flatMap((text) =>
            [...text.matchAll(PLACEHOLDER_PATTERN)].map(([, name]) => name),
          ),
      ),
    ]
      .filter((name) => name !== undefined && !knownList.includes(name))
      .map(
        (name) =>
          `${where} has {{${name}}} in its default, which is neither the answer of an earlier input or select question nor one of ${CONTEXT_NAME_LIST.map((item) => `{{${item}}}`).join(", ")}.`,
      );
  }
  if (question.type === "confirm") {
    return [];
  }
  const valueList = question.choices.map(({ value }) => value);
  return [
    ...[
      ...new Set(
        valueList.filter((value, index) => valueList.indexOf(value) !== index),
      ),
    ].map((value) => `${where} has more than one "${value}" choice.`),
    ...(question.type === "select" &&
    question.default !== undefined &&
    !valueList.includes(question.default)
      ? [
          `${where} defaults to "${question.default}", which is none of its choices.`,
        ]
      : []),
  ];
}

/**
 * Returns `value`, the content of a template's manifest read from `path`, as a manifest, or throws an error that lists all its problems.
 */
export function checkManifest(value: unknown, path: string): Manifest {
  const structureProblemList = isJsonObject(value)
    ? (() => {
        const problemList = keyProblemList(
          value,
          MANIFEST_RULE_MAP,
          "The manifest",
        );
        return problemList.length > 0 || !Array.isArray(value.questions)
          ? problemList
          : value.questions.flatMap((question, index) =>
              questionProblemList(question, `Question ${index + 1}`),
            );
      })()
    : ["The manifest isn't a JSON object."];
  const problemList =
    structureProblemList.length > 0
      ? structureProblemList
      : meaningProblemList(value as unknown as Manifest);
  if (problemList.length > 0) {
    throw new Error(
      `${path} has problems:\n${problemList.map((problem) => `  - ${problem}`).join("\n")}`,
    );
  }
  return value as unknown as Manifest;
}
