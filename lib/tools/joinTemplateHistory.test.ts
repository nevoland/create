import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { expect, test } from "vitest";

import { createGitRepository } from "../../test/createGitRepository.ts";
import { createRecordingReporter } from "../../test/createRecordingReporter.ts";
import { createScriptedAsk } from "../../test/createScriptedAsk.ts";
import { createTempDirectory } from "../../test/createTempDirectory.ts";
import { git } from "../../test/git.ts";
import { TEMPLATE_FILE_MAP } from "../../test/templateFileMap.ts";
import { joinTemplateHistory } from "./joinTemplateHistory.ts";

/**
 * Creates the template with two commits, and returns its path and the hash of its first commit.
 */
async function createTemplate(): Promise<{ first: string; template: string }> {
  const template = await createGitRepository(TEMPLATE_FILE_MAP);
  const first = git(template, ["rev-parse", "HEAD"]);
  await writeFile(join(template, "README.md"), "# Changed\n");
  git(template, ["commit", "--quiet", "--all", "--message", "Change"]);
  return { first, template };
}

/**
 * Creates a project with the given files and the `foundation` remote, fetched.
 */
async function createProject(
  template: string,
  fileMap: Record<string, unknown>,
): Promise<string> {
  // Its own first commit, as GitHub makes for a repository made from a template
  const project = await createGitRepository(
    fileMap,
    "Initial commit of the copy",
  );
  await writeFile(join(project, "notes.md"), "Notes\n");
  git(project, ["add", "--all"]);
  git(project, ["commit", "--quiet", "--message", "Add notes"]);
  git(project, ["remote", "add", "foundation", template]);
  git(project, ["fetch", "--quiet", "foundation"]);
  return project;
}

test("merges the commit of the template that has the files of the project's first commit, keeping the project's files, without committing", async () => {
  const { first, template } = await createTemplate();
  const project = await createProject(template, TEMPLATE_FILE_MAP);
  const { lineList, reporter } = createRecordingReporter();
  expect(await joinTemplateHistory(project, reporter)).toBe(first);
  expect(git(project, ["rev-parse", "MERGE_HEAD"])).toBe(first);
  expect(await readFile(join(project, "README.md"), "utf8")).toBe(
    TEMPLATE_FILE_MAP["README.md"],
  );
  expect(lineList).toEqual([
    `info: Joined the history of the template at ${first.slice(0, 7)}.`,
  ]);
  git(project, ["commit", "--quiet", "--message", "Join"]);
  expect(git(project, ["log", "-1", "--format=%P"]).split(" ")).toContain(
    first,
  );
});

test("does nothing when the project already shares the template's history", async () => {
  const { template } = await createTemplate();
  const directory = await createTempDirectory({});
  git(directory, [
    "clone",
    "--quiet",
    "--origin",
    "foundation",
    template,
    "fork",
  ]);
  const { lineList, reporter } = createRecordingReporter();
  expect(
    await joinTemplateHistory(join(directory, "fork"), reporter),
  ).toBeUndefined();
  expect(lineList).toEqual([]);
});

test("asks which commit to join when none has the files of the project's first commit", async () => {
  const { first, template } = await createTemplate();
  const project = await createProject(template, { "README.md": "# Other\n" });
  const { reporter } = createRecordingReporter();
  const { ask, askedList } = createScriptedAsk([first]);
  expect(await joinTemplateHistory(project, reporter, ask)).toBe(first);
  expect(askedList).toEqual([
    {
      defaultAnswer: "",
      question: expect.objectContaining({
        choices: [
          {
            name: expect.stringMatching(/^[0-9a-f]{7} Change$/),
            value: expect.any(String),
          },
          { name: `${first.slice(0, 7)} Initial commit`, value: first },
          { name: "None: leave the histories apart", value: "" },
        ],
        type: "select",
      }),
    },
  ]);
  expect(git(project, ["rev-parse", "MERGE_HEAD"])).toBe(first);
});

test("leaves the histories apart, with a warning, when no commit is chosen", async () => {
  const { template } = await createTemplate();
  const warning =
    "warn: No commit of the template has the files of the project's first commit, so the histories stay apart. To join them, so that the project can merge the template's changes, run git merge --allow-unrelated-histories --strategy=ours with the commit of foundation that the project started from.";
  const project = await createProject(template, { "README.md": "# Other\n" });
  const { lineList, reporter } = createRecordingReporter();
  expect(await joinTemplateHistory(project, reporter)).toBeUndefined();
  const { ask } = createScriptedAsk([""]);
  expect(await joinTemplateHistory(project, reporter, ask)).toBeUndefined();
  expect(lineList).toEqual([warning, warning]);
  expect(() => git(project, ["rev-parse", "--verify", "MERGE_HEAD"])).toThrow(
    "Needed a single revision",
  );
});
