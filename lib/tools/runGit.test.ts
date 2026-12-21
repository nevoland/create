import { expect, test } from "vitest";

import { createGitRepository } from "../../test/createGitRepository.ts";
import { runGit } from "./runGit.ts";

test("returns the output of Git without the line breaks around it", async () => {
  const directory = await createGitRepository({ "README.md": "# Read me\n" });
  expect(runGit(directory, ["log", "--format=%n%s%n"])).toBe("Initial commit");
});

test("throws with what Git printed when it fails", async () => {
  const directory = await createGitRepository({ "README.md": "# Read me\n" });
  expect(() => runGit(directory, ["rev-parse", "--verify", "missing"])).toThrow(
    "git rev-parse --verify missing failed: fatal: Needed a single revision",
  );
});
