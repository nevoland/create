import { spawnSync } from "node:child_process";
import { readFile, realpath } from "node:fs/promises";
import { isAbsolute, join, relative, sep } from "node:path";

import type { AnswerMap, Ask, Reporter } from "../types.ts";
import { runCommand } from "./runCommand.ts";
import { runCommandLine } from "./runCommandLine.ts";

interface NextStep {
  /**
   * Command line of the step, listed when it doesn't run.
   */
  commandLine: string;
  /**
   * Question that offers to run the step.
   */
  message: string;
  /**
   * Runs the step once accepted, its output going to the terminal, and tells whether it succeeded.
   */
  run: (ask: Ask) => Promise<boolean>;
}

/**
 * Runs a command in `root` without the shell, its output going to the terminal, and tells whether it succeeded.
 */
function runInTerminal(
  command: string,
  argumentList: readonly string[],
  root: string,
): boolean {
  return (
    spawnSync(command, argumentList, { cwd: root, stdio: "inherit" }).status ===
    0
  );
}

function textAnswer(
  answerMap: Readonly<AnswerMap>,
  name: string,
): string | undefined {
  const answer = answerMap[name];
  return typeof answer === "string" && answer !== "" ? answer : undefined;
}

async function hasScript(root: string, name: string): Promise<boolean> {
  const text = await readFile(join(root, "package.json"), "utf8").catch(
    () => "{}",
  );
  try {
    const { scripts } = JSON.parse(text) as { scripts?: unknown };
    return typeof scripts === "object" && scripts != null && name in scripts;
  } catch {
    return false;
  }
}

/**
 * Returns the step that publishes the project: creating its GitHub repository, from the answers to the `owner` and `name` questions, when it has no `origin` remote, or else pushing to it.
 */
function publishStepList(
  root: string,
  answerMap: Readonly<AnswerMap>,
): NextStep[] {
  if (runCommand("git", ["remote", "get-url", "origin"], root) !== undefined) {
    const upstream = runCommand(
      "git",
      ["rev-parse", "--abbrev-ref", "@{upstream}"],
      root,
    );
    const argumentList =
      upstream === undefined
        ? ["push", "--set-upstream", "origin", "HEAD"]
        : ["push"];
    return [
      {
        commandLine: `git ${argumentList.join(" ")}`,
        message: "Push the setup's commit to origin?",
        run: async () => runInTerminal("git", argumentList, root),
      },
    ];
  }
  const owner = textAnswer(answerMap, "owner");
  const name = textAnswer(answerMap, "name");
  if (owner === undefined || name === undefined) {
    return [];
  }
  const description = textAnswer(answerMap, "description");
  return [
    {
      commandLine: `gh repo create ${owner}/${name} --private --source . --remote origin --push`,
      message: `Create the GitHub repository ${owner}/${name} with the GitHub CLI, and push the project to it?`,
      async run(ask) {
        const visibility = await ask(
          {
            choices: [{ value: "private" }, { value: "public" }],
            default: "private",
            message: "Visibility of the repository?",
            name: "visibility",
            type: "select",
          },
          "private",
        );
        return runInTerminal(
          "gh",
          [
            "repo",
            "create",
            `${owner}/${name}`,
            `--${String(visibility)}`,
            ...(description === undefined
              ? []
              : ["--description", description]),
            "--source",
            ".",
            "--remote",
            "origin",
            "--push",
          ],
          root,
        );
      },
    },
  ];
}

/**
 * Asks whether to run each step, in order, and runs it when accepted, until one is declined or fails. Returns the number of steps that ran.
 */
function ranStepCount(
  stepList: readonly NextStep[],
  ask: Ask,
): Promise<number> {
  return stepList.reduce<Promise<number>>(async (previous, step, index) => {
    const count = await previous;
    if (count < index) {
      return count;
    }
    const accepted = await ask(
      { message: step.message, name: "step", type: "confirm" },
      true,
    );
    return accepted === true && (await step.run(ask)) ? count + 1 : count;
  }, Promise.resolve(0));
}

/**
 * Returns the folder to go to from `cwd` to reach `root`: its path relative to `cwd` when it's inside, else its absolute path, or `undefined` when it's `cwd` itself.
 */
async function folderToGo(
  cwd: string,
  root: string,
): Promise<string | undefined> {
  const realRoot = await realpath(root);
  const folder = relative(await realpath(cwd), realRoot);
  if (folder === "") {
    return undefined;
  }
  return folder === ".." || folder.startsWith(`..${sep}`) || isAbsolute(folder)
    ? realRoot
    : folder;
}

/**
 * Offers the steps that follow the setup of the project at `root`, with `ask`, and lists those left, with the folder to go to when it isn't `cwd`. The steps are publishing the project, by creating its GitHub repository, from the answers to the `owner` and `name` questions, when it has no `origin` remote, or else by pushing to it, then running its `setup:github` script, which applies the files of its `.github` folder to the repository, when it has one. Without `ask`, every step is listed.
 */
export async function offerNextSteps(
  root: string,
  cwd: string,
  answerMap: Readonly<AnswerMap>,
  reporter: Reporter,
  ask?: Ask,
): Promise<void> {
  const stepList = [
    ...publishStepList(root, answerMap),
    ...((await hasScript(root, "setup:github"))
      ? [
          {
            commandLine: "npm run setup:github",
            message:
              "Apply the rulesets and settings of the .github folder to the GitHub repository?",
            run: async () => runCommandLine("npm run setup:github", root),
          },
        ]
      : []),
  ];
  const ranCount = ask === undefined ? 0 : await ranStepCount(stepList, ask);
  const folder = await folderToGo(cwd, root);
  const leftList = [
    ...(folder === undefined ? [] : [`cd ${folder}`]),
    ...stepList.slice(ranCount).map(({ commandLine }) => commandLine),
  ];
  if (leftList.length > 0) {
    reporter.info(
      `Next steps:\n${leftList.map((line) => `  ${line}`).join("\n")}`,
    );
  }
  const contributing = await readFile(join(root, "CONTRIBUTING.md"), "utf8")
    .then(() => true)
    .catch(() => false);
  if (contributing) {
    reporter.info("CONTRIBUTING.md describes the rest of the setup.");
  }
}
