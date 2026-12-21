import { realpath, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { expect, test } from "vitest";

import { createGitRepository } from "../../test/createGitRepository.ts";
import { createRecordingReporter } from "../../test/createRecordingReporter.ts";
import { createScriptedAsk } from "../../test/createScriptedAsk.ts";
import { createTempDirectory } from "../../test/createTempDirectory.ts";
import { git } from "../../test/git.ts";
import { offerNextSteps } from "./offerNextSteps.ts";

const ANSWER_MAP = { description: "A library", name: "my-lib", owner: "me" };

test("lists the steps left without a terminal: going to the project, creating its GitHub repository and applying its settings", async () => {
  const cwd = await createTempDirectory({});
  const root = join(cwd, "my-lib");
  git(cwd, ["init", "--quiet", "my-lib"]);
  await writeFile(
    join(root, "package.json"),
    JSON.stringify({ scripts: { "setup:github": "setup-github" } }),
  );
  await writeFile(join(root, "CONTRIBUTING.md"), "# Contributing\n");
  const { lineList, reporter } = createRecordingReporter();
  await offerNextSteps(root, cwd, ANSWER_MAP, reporter);
  expect(lineList).toEqual([
    "info: Next steps:\n  cd my-lib\n  gh repo create me/my-lib --private --source . --remote origin --push\n  npm run setup:github",
    "info: CONTRIBUTING.md describes the rest of the setup.",
  ]);
});

test("names a project outside the current folder by its absolute path", async () => {
  const cwd = await createTempDirectory({});
  const root = await createGitRepository({});
  const { lineList, reporter } = createRecordingReporter();
  await offerNextSteps(root, cwd, ANSWER_MAP, reporter);
  expect(lineList).toEqual([
    `info: Next steps:\n  cd ${await realpath(root)}\n  gh repo create me/my-lib --private --source . --remote origin --push`,
  ]);
});

test("lists nothing without a repository to create or push to", async () => {
  const root = await createGitRepository({ "package.json": "{" });
  const { lineList, reporter } = createRecordingReporter();
  await offerNextSteps(root, root, { name: "my-lib" }, reporter);
  expect(lineList).toEqual([]);
});

test("offers to push to the origin remote, then to apply the settings, and lists the steps declined", async () => {
  const remote = await createTempDirectory({});
  git(remote, ["init", "--quiet", "--bare"]);
  const root = await createGitRepository({
    "package.json": {
      scripts: {
        "setup:github":
          "node --eval \"require('node:fs').writeFileSync('setup.txt', '')\"",
      },
    },
  });
  git(root, ["remote", "add", "origin", remote]);
  const { lineList, reporter } = createRecordingReporter();
  const declining = createScriptedAsk([false]);
  await offerNextSteps(root, root, ANSWER_MAP, reporter, declining.ask);
  expect(declining.askedList.map(({ question }) => question.message)).toEqual([
    "Push the setup's commit to origin?",
  ]);
  expect(lineList).toEqual([
    "info: Next steps:\n  git push --set-upstream origin HEAD\n  npm run setup:github",
  ]);
  const accepting = createScriptedAsk([true, true]);
  await offerNextSteps(root, root, ANSWER_MAP, reporter, accepting.ask);
  expect(git(remote, ["rev-parse", "main"])).toBe(
    git(root, ["rev-parse", "HEAD"]),
  );
  expect(git(root, ["status", "--porcelain"])).toBe("?? setup.txt");
  expect(lineList).toHaveLength(1);
  await offerNextSteps(root, root, ANSWER_MAP, reporter);
  expect(lineList[1]).toBe(
    "info: Next steps:\n  git push\n  npm run setup:github",
  );
});
