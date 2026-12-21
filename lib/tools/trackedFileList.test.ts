import { writeFile } from "node:fs/promises";
import { join } from "node:path";

import { expect, test } from "vitest";

import { createGitRepository } from "../../test/createGitRepository.ts";
import { trackedFileList } from "./trackedFileList.ts";

test("lists the files that Git tracks, whatever their name", async () => {
  const directory = await createGitRepository({
    ".github/rulesets/main.json": {},
    "a file.md": "",
    "é.txt": "",
  });
  await writeFile(join(directory, "untracked.txt"), "");
  expect(trackedFileList(directory)).toEqual([
    ".github/rulesets/main.json",
    "a file.md",
    "é.txt",
  ]);
});
