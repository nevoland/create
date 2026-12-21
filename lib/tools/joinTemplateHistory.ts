import { TEMPLATE_REMOTE } from "../constants.ts";
import type { Ask, Reporter } from "../types.ts";
import { runGit } from "./runGit.ts";

/**
 * Number of recent commits of the template offered when none has the files of the project's first commit.
 */
const OFFERED_COMMIT_COUNT = 10;

/**
 * Returns the commits that `argumentList` lists with `git log`, as their hash and tree, or their hash and subject.
 */
function logPairList(
  root: string,
  argumentList: readonly string[],
): [string, string][] {
  return runGit(root, ["log", ...argumentList])
    .split("\n")
    .filter((line) => line !== "")
    .map((line) => {
      const [hash = "", ...rest] = line.split(" ");
      return [hash, rest.join(" ")];
    });
}

/**
 * Asks which commit of the template the history joins, among the recent ones, or none.
 */
async function chooseCommit(root: string, ask: Ask): Promise<string> {
  const answer = await ask(
    {
      choices: [
        ...logPairList(root, [
          `--max-count=${OFFERED_COMMIT_COUNT}`,
          `--remotes=${TEMPLATE_REMOTE}`,
          "--format=%H %s",
        ]).map(([hash, subject]) => ({
          name: `${hash.slice(0, 7)} ${subject}`,
          value: hash,
        })),
        { name: "None: leave the histories apart", value: "" },
      ],
      default: "",
      message:
        "No commit of the template has the files of the project's first commit. Which one should the project's history join?",
      name: "commit",
      type: "select",
    },
    "",
  );
  return typeof answer === "string" ? answer : "";
}

/**
 * Prepares the setup's commit to join the history of the template, which the `foundation` remote fetched, to that of the project at `root`, whose files come from the template without its history, such as a repository made with "Use this template" on GitHub. The commit of the template whose files are those of the project's first commit gets merged, keeping the project's files and without committing, so that the next commit joins both histories. Does nothing when the project already shares the template's history, such as a fork. When no commit of the template has the same files, `ask` chooses one, if given, and otherwise the histories stay apart, with a warning. Returns the merged commit, if any.
 */
export async function joinTemplateHistory(
  root: string,
  reporter: Reporter,
  ask?: Ask,
): Promise<string | undefined> {
  const templateCommitList = logPairList(root, [
    `--remotes=${TEMPLATE_REMOTE}`,
    "--format=%H %T",
  ]);
  const projectCommitSet = new Set(
    runGit(root, ["rev-list", "HEAD"]).split("\n"),
  );
  if (templateCommitList.some(([hash]) => projectCommitSet.has(hash))) {
    return undefined;
  }
  const rootTreeSet = new Set(
    runGit(root, ["log", "--max-parents=0", "--format=%T", "HEAD"]).split("\n"),
  );
  const matchingCommit = templateCommitList.find(([, tree]) =>
    rootTreeSet.has(tree),
  )?.[0];
  const commit =
    matchingCommit ??
    (ask === undefined ? undefined : await chooseCommit(root, ask));
  if (commit === undefined || commit === "") {
    reporter.warn(
      `No commit of the template has the files of the project's first commit, so the histories stay apart. To join them, so that the project can merge the template's changes, run git merge --allow-unrelated-histories --strategy=ours with the commit of ${TEMPLATE_REMOTE} that the project started from.`,
    );
    return undefined;
  }
  runGit(root, [
    "merge",
    "--quiet",
    "--no-commit",
    "--no-ff",
    "--allow-unrelated-histories",
    "--strategy=ours",
    commit,
  ]);
  reporter.info(`Joined the history of the template at ${commit.slice(0, 7)}.`);
  return commit;
}
