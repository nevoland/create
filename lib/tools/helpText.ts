import { TEMPLATE_REMOTE, TEMPLATE_URL } from "../constants.ts";
import type { Question } from "../types.ts";
import { allQuestionList } from "./allQuestionList.ts";
import { schemaUrl } from "./schemaUrl.ts";

/**
 * Width of the column of the options, before their description.
 */
const OPTION_WIDTH = 26;

function optionLine(option: string, description: string): string {
  return option.length < OPTION_WIDTH
    ? `  ${option.padEnd(OPTION_WIDTH)}${description}`
    : `  ${option}\n  ${" ".repeat(OPTION_WIDTH)}${description}`;
}

function questionLine(question: Question): string {
  const message = question.message ?? "";
  switch (question.type) {
    case "checkbox":
      return optionLine(
        `--${question.name} <values>`,
        `${message} Some of ${question.choices.map(({ value }) => value).join(", ")}, separated by commas`,
      );
    case "confirm":
      return optionLine(`--[no-]${question.name}`, message);
    case "input":
      return optionLine(`--${question.name} <text>`, message);
    case "select":
      return optionLine(
        `--${question.name} <value>`,
        `${message} One of ${question.choices.map(({ value }) => value).join(", ")}`,
      );
    default:
      return question satisfies never;
  }
}

/**
 * Returns the summary of the command's usage, with the options that answer `questionList`, the questions of a template, when given. The version of the package sets the major version of the schema address.
 */
export function helpText(version: string, questionList?: Question[]): string {
  const questionText =
    questionList === undefined
      ? ""
      : `
Options that answer the questions of the template.json of this folder:
${allQuestionList(questionList)
  .filter(({ message }) => message !== undefined)
  .map(questionLine)
  .join("\n")}
`;
  return `@nevoland/create ${version}
Creates a project from the ${TEMPLATE_REMOTE} template, or finishes setting up a
repository made from it, such as with "Use this template" on GitHub.

Usage:
  npm init @nevoland [<folder>] [-- <options>]

With a folder, the template is cloned there, with its remote named
${TEMPLATE_REMOTE}, and the project starts on the main branch. The name of the folder
answers the name question of the template when it fits, unless --name or
--answers answers it. Without a folder:
  - In a repository made from the template, whose root holds its
    template.json, that repository is set up:
    - A clone of the template itself, once confirmed, gets its origin remote
      renamed to ${TEMPLATE_REMOTE}
    - Another repository gets the ${TEMPLATE_REMOTE} remote, and the template's
      history, joined at the commit that has the files of its first commit,
      with the setup's commit
  - Elsewhere, the name of the project is asked, and the template is cloned
    into a folder of that name, as if it had been given

Then create:
  1. Asks the questions of the template's template.json, which options can
     answer
  2. Sets up the files: deletes those that the answers leave out, keeps or
     removes the regions between part:<question> markers, patches JSON files,
     and replaces the {{<question>}} placeholders with the answers
  3. Saves the answers in .github/${TEMPLATE_REMOTE}.json
  4. Runs the commands of the template, such as npm install
  5. Commits the result
  6. Offers to create the GitHub repository, or to push to it, and to apply
     the settings of the .github folder with npm run setup:github

Options:
${[
  optionLine("--<question> <answer>", "Answers a question of the template"),
  optionLine("--[no-]<question>", "Answers a yes or no question"),
  optionLine(
    "--answers <file>",
    "Takes the answers of a file such as the\n" +
      `${" ".repeat(OPTION_WIDTH + 2)}.github/${TEMPLATE_REMOTE}.json of another project, for the\n` +
      `${" ".repeat(OPTION_WIDTH + 2)}questions that no option answers`,
  ),
  optionLine(
    "-y, --yes",
    "Takes the default answer of each question that no\n" +
      `${" ".repeat(OPTION_WIDTH + 2)}option answers, and confirms setting up a clone of\n` +
      `${" ".repeat(OPTION_WIDTH + 2)}the template itself`,
  ),
  optionLine("--no-commit", "Leaves the changes uncommitted"),
  optionLine("--from <address>", "Template to clone, instead of"),
  `  ${" ".repeat(OPTION_WIDTH)}${TEMPLATE_URL}`,
  optionLine("--ref <branch or tag>", "Branch or tag of the template to clone"),
  optionLine(
    "-h, --help",
    "Prints this summary, with the options of the\n" +
      `${" ".repeat(OPTION_WIDTH + 2)}questions of the template.json of the current folder`,
  ),
  optionLine("--version", "Prints the version"),
].join("\n")}
${questionText}
JSON schema, for the "$schema" key of template.json:
  ${schemaUrl(version, "template")}
`;
}
