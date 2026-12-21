import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { expect, test } from "vitest";

import { createTempDirectory } from "../../test/createTempDirectory.ts";
import { runCommandLine } from "./runCommandLine.ts";

test("runs a command line with the shell in a folder, and tells whether it succeeded", async () => {
  const directory = await createTempDirectory({});
  expect(runCommandLine("echo ran > ran.txt", directory, true)).toBe(true);
  expect(await readFile(join(directory, "ran.txt"), "utf8")).toBe("ran\n");
  expect(runCommandLine("exit 3", directory, true)).toBe(false);
});
