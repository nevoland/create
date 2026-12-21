import { mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { expect, test } from "vitest";

import { createGitRepository } from "../../test/createGitRepository.ts";
import { createRecordingReporter } from "../../test/createRecordingReporter.ts";
import { createScriptedAsk } from "../../test/createScriptedAsk.ts";
import { createTempDirectory } from "../../test/createTempDirectory.ts";
import { git } from "../../test/git.ts";
import {
  TEMPLATE_FILE_MAP,
  TEMPLATE_MANIFEST,
} from "../../test/templateFileMap.ts";
import { createProject } from "./createProject.ts";

/**
 * Creates the template with two commits, the second one changing the README, and returns its path and the hash of its first commit.
 */
async function createTemplate(
  fileMap: Record<string, unknown> = TEMPLATE_FILE_MAP,
): Promise<{ first: string; template: string }> {
  const template = await createGitRepository(fileMap);
  const first = git(template, ["rev-parse", "HEAD"]);
  await writeFile(
    join(template, "README.md"),
    `${String(fileMap["README.md"])}\nChanged\n`,
  );
  git(template, ["commit", "--quiet", "--all", "--message", "Change"]);
  git(template, ["branch", "next"]);
  return { first, template };
}

async function readJson(path: string): Promise<unknown> {
  return JSON.parse(await readFile(path, "utf8"));
}

test("creates a project from a clone of the template in a new folder", async () => {
  const { template } = await createTemplate();
  const cwd = await createTempDirectory({});
  const { lineList, reporter } = createRecordingReporter();
  await createProject({
    cwd,
    directory: "my-lib",
    from: template,
    optionList: ["--yes", "--title", "My lib", "--no-client"],
    reporter,
  });
  const root = join(cwd, "my-lib");
  expect(await readFile(join(root, "README.md"), "utf8")).toBe(
    "# My lib\n\n\nChanged\n",
  );
  expect(await readJson(join(root, "package.json"))).toEqual({
    name: "my-lib",
    private: true,
    scripts: { test: "vitest" },
  });
  expect(await readJson(join(root, ".github/foundation.json"))).toEqual({
    answers: {
      client: false,
      name: "my-lib",
      owner: "nevoland",
      server: false,
      template: false,
      title: "My lib",
    },
  });
  expect((await readdir(root)).sort()).toEqual([
    ".git",
    ".github",
    "README.md",
    "command.txt",
    "package.json",
  ]);
  expect(git(root, ["log", "--format=%s"])).toBe(
    "chore: set up my-lib from foundation\nChange\nInitial commit",
  );
  expect(git(root, ["status", "--porcelain"])).toBe("");
  expect(git(root, ["remote"])).toBe("foundation");
  expect(git(root, ["branch", "--format=%(refname:short)|%(upstream)"])).toBe(
    "main|",
  );
  expect(lineList).toEqual([
    `info: Cloning ${template} into my-lib…`,
    "info: Set up 2 files and removed 3, with the answers saved in .github/foundation.json.",
    "info: > echo ran > command.txt",
    'info: Committed "chore: set up my-lib from foundation".',
    "info: Next steps:\n  cd my-lib\n  gh repo create nevoland/my-lib --private --source . --remote origin --push",
  ]);
});

test("takes the answers of another project with --answers, and removes the clone when its file can't be read", async () => {
  const { template } = await createTemplate();
  const cwd = await createTempDirectory({
    "my-lib/.github/foundation.json": {
      answers: {
        client: false,
        name: "my-lib",
        owner: "me",
        server: false,
        template: false,
        title: "My lib",
      },
    },
  });
  const { reporter } = createRecordingReporter();
  await createProject({
    cwd,
    directory: "my-copy",
    from: template,
    optionList: [
      "--answers",
      "my-lib/.github/foundation.json",
      "--name",
      "my-copy",
      "--no-commit",
    ],
    reporter,
  });
  expect(await readJson(join(cwd, "my-copy/.github/foundation.json"))).toEqual({
    answers: {
      client: false,
      name: "my-copy",
      owner: "me",
      server: false,
      template: false,
      title: "My lib",
    },
  });
  await expect(
    createProject({
      cwd,
      directory: "my-other",
      from: template,
      optionList: ["--answers", "missing.json", "--yes"],
      reporter,
    }),
  ).rejects.toThrow("--answers: missing.json can't be read (ENOENT");
  expect((await readdir(cwd)).sort()).toEqual(["my-copy", "my-lib"]);
});

test("takes the answers of --answers when setting up a repository made from the template, the defaults answering the rest with --yes", async () => {
  const { template } = await createTemplate();
  const folder = await createTempDirectory({
    "foundation.json": {
      answers: { client: false, name: "my-lib", owner: "me" },
    },
  });
  const root = await createGitRepository(
    TEMPLATE_FILE_MAP,
    "Initial commit of the copy",
  );
  const { reporter } = createRecordingReporter();
  await createProject({
    cwd: root,
    from: template,
    optionList: ["--answers", join(folder, "foundation.json"), "--yes"],
    reporter,
  });
  expect(await readJson(join(root, ".github/foundation.json"))).toEqual({
    answers: {
      client: false,
      name: "my-lib",
      owner: "me",
      server: false,
      template: false,
      title: "my-lib",
    },
  });
});

test("asks the questions in the terminal, and runs the commands of the selected sections", async () => {
  const { template } = await createTemplate();
  const cwd = await createTempDirectory({});
  const { reporter } = createRecordingReporter();
  const { ask, askedList } = createScriptedAsk([
    "my-app",
    "My app",
    "me",
    true,
    true,
    false,
  ]);
  await createProject({
    ask,
    cwd,
    directory: "app",
    from: template,
    optionList: [],
    reporter,
  });
  expect(askedList.map(({ question }) => question.name)).toEqual([
    "name",
    "title",
    "owner",
    "client",
    "server",
    "step",
  ]);
  expect(askedList[0]?.defaultAnswer).toBe("app");
  const root = join(cwd, "app");
  expect(await readFile(join(root, "server.txt"), "utf8")).toBe("server\n");
  expect(await readFile(join(root, "src/client/main.ts"), "utf8")).toBe(
    'export const title = "My app";\n',
  );
  expect(git(root, ["log", "-1", "--format=%s"])).toBe(
    "chore: set up my-app from foundation",
  );
});

test("clones a branch of the template, and starts on the main branch", async () => {
  const { template } = await createTemplate();
  const cwd = await createTempDirectory({});
  const { reporter } = createRecordingReporter();
  await createProject({
    cwd,
    directory: "my-lib",
    from: template,
    optionList: ["--yes", "--no-commit"],
    ref: "next",
    reporter,
  });
  const root = join(cwd, "my-lib");
  expect(git(root, ["branch", "--format=%(refname:short)"])).toBe("main");
  expect(git(root, ["log", "-1", "--format=%s"])).toBe("Change");
  expect(git(root, ["status", "--porcelain"])).not.toBe("");
});

test("leaves the folder as it was when the questions fail", async () => {
  const { template } = await createTemplate();
  const cwd = await createTempDirectory({ "full/file.txt": "" });
  const { reporter } = createRecordingReporter();
  const cancelled = Object.assign(new Error("Cancelled"), {
    name: "ExitPromptError",
  });
  await expect(
    createProject({
      ask: () => Promise.reject(cancelled),
      cwd,
      directory: "my-lib",
      from: template,
      optionList: [],
      reporter,
    }),
  ).rejects.toBe(cancelled);
  await mkdir(join(cwd, "empty"));
  await expect(
    createProject({
      cwd,
      directory: "empty",
      from: template,
      optionList: ["--unknown"],
      reporter,
    }),
  ).rejects.toThrow(
    expect.objectContaining({ code: "ERR_PARSE_ARGS_UNKNOWN_OPTION" }),
  );
  expect((await readdir(cwd)).sort()).toEqual(["empty", "full"]);
  expect(await readdir(join(cwd, "empty"))).toEqual([]);
  await expect(
    createProject({
      cwd,
      directory: "full",
      from: template,
      optionList: ["--yes"],
      reporter,
    }),
  ).rejects.toThrow(
    "full already exists and isn't empty: choose another folder.",
  );
});

test("sets up a clone of the template itself once confirmed, its origin remote becoming foundation", async () => {
  const { template } = await createTemplate();
  const cwd = await createTempDirectory({});
  git(cwd, ["clone", "--quiet", template, "my-app"]);
  const root = join(cwd, "my-app");
  const { lineList, reporter } = createRecordingReporter();
  await expect(
    createProject({ cwd: root, from: template, optionList: [], reporter }),
  ).rejects.toThrow(
    "is a clone of the template itself: pass --yes to set it up as a new project, its origin remote becoming foundation.",
  );
  const declining = createScriptedAsk([false]);
  await createProject({
    ask: declining.ask,
    cwd: root,
    from: template,
    optionList: [],
    reporter,
  });
  expect(lineList).toEqual(["info: Nothing changed."]);
  expect(git(root, ["remote"])).toBe("origin");
  await createProject({
    cwd: root,
    from: template,
    optionList: ["--yes", "--no-client"],
    reporter,
  });
  expect(git(root, ["remote"])).toBe("foundation");
  expect(git(root, ["branch", "--format=%(refname:short)|%(upstream)"])).toBe(
    "main|",
  );
  expect(git(root, ["log", "-1", "--format=%s"])).toBe(
    "chore: set up my-app from foundation",
  );
  await expect(
    createProject({ cwd: root, from: template, optionList: [], reporter }),
  ).rejects.toThrow(
    "is already set up from the template, with the answers in .github/foundation.json.",
  );
});

test("sets up a repository made from the template, joining the template's history at the commit of its files", async () => {
  const { first, template } = await createTemplate();
  const remote = await createTempDirectory({});
  git(remote, ["init", "--quiet", "--bare", "my-copy.git"]);
  const root = await createGitRepository(
    TEMPLATE_FILE_MAP,
    "Initial commit of the copy",
  );
  git(root, ["remote", "add", "origin", join(remote, "my-copy.git")]);
  const { lineList, reporter } = createRecordingReporter();
  await createProject({
    cwd: root,
    from: template,
    optionList: ["--yes", "--no-client"],
    reporter,
  });
  expect(git(root, ["remote"])).toBe("foundation\norigin");
  expect(git(root, ["log", "-1", "--format=%s|%P"])).toBe(
    `chore: set up my-copy from foundation|${git(root, ["rev-parse", "HEAD^1"])} ${first}`,
  );
  expect(lineList).toContain(
    `info: Joined the history of the template at ${first.slice(0, 7)}.`,
  );
  expect(lineList.at(-1)).toBe(
    "info: Next steps:\n  git push --set-upstream origin HEAD",
  );
});

test("leaves the join of the histories to the next commit with --no-commit", async () => {
  const { first, template } = await createTemplate();
  const root = await createGitRepository(
    TEMPLATE_FILE_MAP,
    "Initial commit of the copy",
  );
  const { lineList, reporter } = createRecordingReporter();
  await createProject({
    cwd: root,
    from: template,
    optionList: ["--yes", "--no-commit", "--name", "my-lib"],
    reporter,
  });
  expect(git(root, ["rev-parse", "MERGE_HEAD"])).toBe(first);
  expect(git(root, ["log", "--format=%s"])).toBe("Initial commit of the copy");
  expect(lineList.at(-1)).toBe(
    "info: The changes aren't committed: review them, then commit them with git add --all and git commit.",
  );
});

test("refuses a folder that isn't a repository made from the template, or has changes", async () => {
  const { template } = await createTemplate();
  const { reporter } = createRecordingReporter();
  const folder = await createTempDirectory({});
  await expect(
    createProject({ cwd: folder, from: template, optionList: [], reporter }),
  ).rejects.toThrow(
    `${folder} isn't in a Git repository: pass the folder of a new project to create it from the template.`,
  );
  const other = await createGitRepository({ "README.md": "# Other\n" });
  await expect(
    createProject({ cwd: other, from: template, optionList: [], reporter }),
  ).rejects.toThrow(
    "has no template.json, so it's neither the template nor a repository made from it.",
  );
  const changed = await createGitRepository(TEMPLATE_FILE_MAP);
  await writeFile(join(changed, "README.md"), "# Changed\n");
  await expect(
    createProject({ cwd: changed, from: template, optionList: [], reporter }),
  ).rejects.toThrow(
    "has changes that aren't committed: commit or stash them first, since create commits what it sets up.",
  );
});

test("lists the commands left when one fails", async () => {
  const { template } = await createTemplate({
    ...TEMPLATE_FILE_MAP,
    "template.json": {
      ...TEMPLATE_MANIFEST,
      commands: ["exit 3", "echo later > later.txt"],
    },
  });
  const cwd = await createTempDirectory({});
  const { reporter } = createRecordingReporter();
  await expect(
    createProject({
      cwd,
      directory: "my-lib",
      from: template,
      optionList: ["--yes"],
      reporter,
    }),
  ).rejects.toThrow(
    '"exit 3" failed. Once fixed, run the commands left, then commit:\n  exit 3\n  echo later > later.txt',
  );
  expect(
    (await stat(join(cwd, "my-lib/.github/foundation.json"))).isFile(),
  ).toBe(true);
});
