import { expect, test } from "vitest";

import { createGitRepository } from "../../test/createGitRepository.ts";
import { createTempDirectory } from "../../test/createTempDirectory.ts";
import { git } from "../../test/git.ts";
import { switchToMainBranch } from "./switchToMainBranch.ts";

async function createClone(branch: string): Promise<string> {
  const template = await createGitRepository({ "README.md": "# Template\n" });
  git(template, ["branch", "next"]);
  const directory = await createTempDirectory({});
  git(directory, ["clone", "--quiet", "--branch", branch, template, "clone"]);
  return `${directory}/clone`;
}

test("puts a clone on its main branch without upstream", async () => {
  const clone = await createClone("main");
  switchToMainBranch(clone);
  expect(git(clone, ["branch", "--show-current"])).toBe("main");
  expect(() => git(clone, ["rev-parse", "@{upstream}"])).toThrow(
    "no upstream configured for branch 'main'",
  );
});

test("deletes the branch that a clone of another branch started on, when asked", async () => {
  const clone = await createClone("next");
  switchToMainBranch(clone, true);
  expect(git(clone, ["branch", "--format=%(refname:short)"])).toBe("main");
  expect(() => git(clone, ["rev-parse", "@{upstream}"])).toThrow(
    "no upstream configured for branch 'main'",
  );
  const otherClone = await createClone("next");
  switchToMainBranch(otherClone);
  expect(git(otherClone, ["branch", "--format=%(refname:short)"])).toBe(
    "main\nnext",
  );
});

test("creates the main branch on a detached commit", async () => {
  const clone = await createClone("main");
  git(clone, ["switch", "--quiet", "--detach"]);
  git(clone, ["branch", "--quiet", "--delete", "main"]);
  switchToMainBranch(clone, true);
  expect(git(clone, ["branch", "--show-current"])).toBe("main");
});
