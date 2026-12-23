import { mkdir, readdir, rm, stat, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";

import {
  ANSWER_FILE_PATH,
  MANIFEST_PATH,
  TEMPLATE_REMOTE,
  TEMPLATE_URL,
} from "../constants.ts";
import type {
  AnswerMap,
  Ask,
  Manifest,
  ProjectOptions,
  QuestionOptions,
  Reporter,
} from "../types.ts";
import { answerProblem } from "./answerProblem.ts";
import { applyAnswers } from "./applyAnswers.ts";
import { collectAnswerMap } from "./collectAnswerMap.ts";
import { createContextValue } from "./createContextValue.ts";
import { joinTemplateHistory } from "./joinTemplateHistory.ts";
import { offerNextSteps } from "./offerNextSteps.ts";
import { parseQuestionOptions } from "./parseQuestionOptions.ts";
import { readAnswerFile } from "./readAnswerFile.ts";
import { readManifest } from "./readManifest.ts";
import { runCommand } from "./runCommand.ts";
import { runCommandLine } from "./runCommandLine.ts";
import { runGit } from "./runGit.ts";
import { sameRepository } from "./sameRepository.ts";
import { selectedSectionList } from "./selectedSectionList.ts";
import { switchToMainBranch } from "./switchToMainBranch.ts";

interface Preparation {
  answerMap: AnswerMap;
  manifest: Manifest;
  questionOptions: QuestionOptions;
  root: string;
}

/**
 * Runs the commands of the template in `root`, in order, and throws with those left when one fails.
 */
function runCommandList(
  commandList: readonly string[],
  root: string,
  reporter: Reporter,
): void {
  const failedIndex = commandList.findIndex((command) => {
    reporter.info(`> ${command}`);
    return !runCommandLine(command, root);
  });
  if (failedIndex !== -1) {
    throw new Error(
      `"${commandList[failedIndex]}" failed. Once fixed, run the commands left, then commit:\n${commandList
        .slice(failedIndex)
        .map((command) => `  ${command}`)
        .join("\n")}`,
    );
  }
}

/**
 * Sets up the files of the project at `root` for the answers, saves them, runs the commands of the template and commits the result, then offers the next steps.
 */
async function setUp(
  { answerMap, manifest, questionOptions, root }: Preparation,
  { ask, cwd, reporter }: ProjectOptions,
): Promise<void> {
  const { changedList, removedList } = await applyAnswers(
    root,
    manifest,
    answerMap,
  );
  const answerPath = join(root, ANSWER_FILE_PATH);
  await mkdir(dirname(answerPath), { recursive: true });
  await writeFile(
    answerPath,
    `${JSON.stringify({ answers: answerMap }, null, 2)}\n`,
  );
  reporter.info(
    `Set up ${changedList.length} files and removed ${removedList.length}, with the answers saved in ${ANSWER_FILE_PATH}.`,
  );
  runCommandList(
    [
      ...(manifest.commands ?? []),
      ...selectedSectionList(manifest.questions, answerMap).flatMap(
        ({ commands = [] }) => commands,
      ),
    ],
    root,
    reporter,
  );
  if (!questionOptions.commit) {
    reporter.info(
      "The changes aren't committed: review them, then commit them with git add --all and git commit.",
    );
    return;
  }
  const name =
    typeof answerMap.name === "string" && answerMap.name !== ""
      ? answerMap.name
      : basename(root);
  const message = `chore: set up ${name} from ${TEMPLATE_REMOTE}`;
  runGit(root, ["add", "--all"]);
  runGit(root, ["commit", "--quiet", "--message", message]);
  reporter.info(`Committed "${message}".`);
  await offerNextSteps(
    root,
    cwd,
    answerMap,
    reporter,
    questionOptions.yes ? undefined : ask,
  );
}

/**
 * Clones the template into the folder of the new project, then asks the questions, the name of the folder answering the template's `name` question as `--name` would, when it fits it and neither `--name` nor the file of `--answers` answers it. Deletes the clone when that fails, such as when the questions are cancelled, leaving the folder as it was: missing, or empty.
 */
async function prepareClone(
  directory: string,
  { ask, cwd, from = TEMPLATE_URL, optionList, ref, reporter }: ProjectOptions,
): Promise<Preparation> {
  const root = resolve(cwd, directory);
  const entryList = await readdir(root).catch(() => undefined);
  if (entryList !== undefined && entryList.length > 0) {
    throw new Error(
      `${directory} already exists and isn't empty: choose another folder.`,
    );
  }
  reporter.info(`Cloning ${from} into ${directory}…`);
  runGit(cwd, [
    "clone",
    "--quiet",
    "--origin",
    TEMPLATE_REMOTE,
    ...(ref === undefined ? [] : ["--branch", ref]),
    "--",
    from,
    root,
  ]);
  try {
    const manifest = await readManifest(root);
    const questionOptions = parseQuestionOptions(
      optionList,
      manifest.questions,
    );
    const fileAnswerMap =
      questionOptions.answers === undefined
        ? undefined
        : await readAnswerFile(questionOptions.answers, cwd);
    const folderName = basename(root);
    const nameQuestion = manifest.questions.find(
      ({ message, name }) => name === "name" && message !== undefined,
    );
    const folderAnswersName =
      nameQuestion !== undefined &&
      questionOptions.flagMap.name === undefined &&
      fileAnswerMap?.name === undefined &&
      answerProblem(nameQuestion, folderName) === undefined;
    const answerMap = await collectAnswerMap(manifest.questions, {
      ask,
      contextValue: createContextValue(root),
      fileAnswerMap,
      flagMap: folderAnswersName
        ? { ...questionOptions.flagMap, name: folderName }
        : questionOptions.flagMap,
      reporter,
      yes: questionOptions.yes,
    });
    switchToMainBranch(root, true);
    return { answerMap, manifest, questionOptions, root };
  } catch (error) {
    // Empties a folder that existed, such as the current one, rather than recreating it: a terminal in it would be left in a deleted folder
    const pathList =
      entryList === undefined
        ? [root]
        : (await readdir(root)).map((entry) => join(root, entry));
    await Promise.all(
      pathList.map((path) => rm(path, { force: true, recursive: true })),
    );
    throw error;
  }
}

/**
 * Asks for the name of the new project, which names its folder, relative to `cwd`, and asks again while that folder exists and isn't empty. Throws without `ask` or with `yes`, since the name has no default.
 */
async function askDirectory(options: ProjectOptions): Promise<string> {
  const { ask, cwd, reporter, yes = false } = options;
  if (ask === undefined || yes) {
    throw new Error(
      `${cwd} isn't in a repository made from the template, and ${yes ? "with --yes" : "without a terminal"}, the name of a new project isn't asked: pass its folder, as in npm init @nevoland my-project.`,
    );
  }
  const directory = String(
    await ask(
      {
        message: "Name of the project?",
        name: "directory",
        pattern: "^\\S(?:.*\\S)?$",
        patternError: "No spaces around the name",
        required: true,
        type: "input",
      },
      "",
    ),
  );
  const entryList = await readdir(resolve(cwd, directory)).catch(
    () => undefined,
  );
  if (entryList !== undefined && entryList.length > 0) {
    reporter.warn(
      `${directory} already exists and isn't empty: choose another name.`,
    );
    return askDirectory(options);
  }
  return directory;
}

/**
 * Asks whether to set up a clone of the template itself as a new project, unless `--yes` confirms it.
 */
async function confirmTemplateClone(
  root: string,
  yes: boolean,
  ask?: Ask,
): Promise<boolean> {
  if (yes) {
    return true;
  }
  if (ask === undefined) {
    throw new Error(
      `${root} is a clone of the template itself: pass --yes to set it up as a new project, its origin remote becoming ${TEMPLATE_REMOTE}.`,
    );
  }
  const answer = await ask(
    {
      default: false,
      message: `This is a clone of the template itself. Set it up as a new project, its origin remote becoming ${TEMPLATE_REMOTE}?`,
      name: "confirm",
      type: "confirm",
    },
    false,
  );
  return answer === true;
}

/**
 * Checks the repository at `root`, made from the template, asks the questions, then prepares its history: a clone of the template itself gets its `origin` remote renamed to `foundation`, and another repository gets the `foundation` remote, when missing, and the template's history. Returns `undefined` when setting up a clone of the template is declined.
 */
async function prepareRepository(
  root: string,
  { ask, cwd, from = TEMPLATE_URL, optionList, reporter }: ProjectOptions,
): Promise<Preparation | undefined> {
  const answerFile = await stat(join(root, ANSWER_FILE_PATH)).catch(
    () => undefined,
  );
  if (answerFile !== undefined) {
    throw new Error(
      `${root} is already set up from the template, with the answers in ${ANSWER_FILE_PATH}: pass the folder of a new project to create one.`,
    );
  }
  const manifest = await readManifest(root);
  const questionOptions = parseQuestionOptions(optionList, manifest.questions);
  if (runGit(root, ["status", "--porcelain"]) !== "") {
    throw new Error(
      `${root} has changes that aren't committed: commit or stash them first, since create commits what it sets up.`,
    );
  }
  const originUrl = runCommand("git", ["remote", "get-url", "origin"], root);
  const templateClone =
    originUrl !== undefined && sameRepository(originUrl, from);
  if (
    templateClone &&
    !(await confirmTemplateClone(root, questionOptions.yes, ask))
  ) {
    reporter.info("Nothing changed.");
    return undefined;
  }
  const answerMap = await collectAnswerMap(manifest.questions, {
    ask,
    contextValue: createContextValue(
      root,
      templateClone ? undefined : originUrl,
    ),
    fileAnswerMap:
      questionOptions.answers === undefined
        ? undefined
        : await readAnswerFile(questionOptions.answers, cwd),
    flagMap: questionOptions.flagMap,
    reporter,
    yes: questionOptions.yes,
  });
  if (templateClone) {
    runGit(root, ["remote", "rename", "origin", TEMPLATE_REMOTE]);
    switchToMainBranch(root);
  } else {
    const templateUrl = runCommand(
      "git",
      ["remote", "get-url", TEMPLATE_REMOTE],
      root,
    );
    if (templateUrl === undefined) {
      runGit(root, ["remote", "add", TEMPLATE_REMOTE, from]);
    }
    reporter.info(`Fetching ${templateUrl ?? from}…`);
    runGit(root, ["fetch", "--quiet", TEMPLATE_REMOTE]);
    await joinTemplateHistory(
      root,
      reporter,
      questionOptions.yes ? undefined : ask,
    );
  }
  return { answerMap, manifest, questionOptions, root };
}

/**
 * Returns the root of the Git repository that holds `cwd` when it's made from the template, as the template's manifest or the answers of its setup at that root tell, or else `undefined`.
 */
async function rootToSetUp(cwd: string): Promise<string | undefined> {
  const root = runCommand("git", ["rev-parse", "--show-toplevel"], cwd);
  if (root === undefined) {
    return undefined;
  }
  const foundList = await Promise.all(
    [MANIFEST_PATH, ANSWER_FILE_PATH].map((path) =>
      stat(join(root, path)).then(
        () => true,
        () => false,
      ),
    ),
  );
  return foundList.includes(true) ? root : undefined;
}

/**
 * Creates a project from the template, or finishes setting up a repository made from it.
 *
 * With `directory`, the template is cloned there, its remote named `foundation`, on the `main` branch without upstream. Without it, the repository that holds `cwd` is set up when it's made from the template, its root holding the template's manifest: a clone of the template itself, once confirmed, gets its `origin` remote renamed to `foundation`, and another repository, such as one made with "Use this template" on GitHub, gets the `foundation` remote and the template's history. A repository already set up, its root holding the answers, is refused. Elsewhere, `ask` asks for the name of the project, and the template is cloned into a folder of that name.
 *
 * The questions of the template's manifest come first, before any change, answered by the flags of `optionList`, by the file of its `--answers` option, or asked with `ask`. In a clone, the name of the folder answers the `name` question when it fits and neither does. Then the files are set up for the answers, which `.github/foundation.json` saves, the commands of the template run, and the result is committed, unless `--no-commit` is given. Last, `ask` offers to publish the project and apply the settings of its `.github` folder to GitHub, and the steps left are listed.
 */
export async function createProject(options: ProjectOptions): Promise<void> {
  const { cwd, directory } = options;
  const root = directory === undefined ? await rootToSetUp(cwd) : undefined;
  const preparation =
    root === undefined
      ? await prepareClone(directory ?? (await askDirectory(options)), options)
      : await prepareRepository(root, options);
  if (preparation !== undefined) {
    await setUp(preparation, options);
  }
}
