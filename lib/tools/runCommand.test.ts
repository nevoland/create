import { realpath } from "node:fs/promises";

import { expect, test } from "vitest";

import { createTempDirectory } from "../../test/createTempDirectory.ts";
import { runCommand } from "./runCommand.ts";

test("returns the trimmed output of a command run in a folder", async () => {
  const directory = await createTempDirectory({});
  expect(
    runCommand(
      "node",
      ["--eval", "process.stdout.write(` ${process.cwd()}\\n`)"],
      directory,
    ),
  ).toBe(await realpath(directory));
});

test("returns undefined when the command fails or prints nothing", () => {
  expect(runCommand("node", ["--eval", "process.exit(1)"])).toBeUndefined();
  expect(runCommand("node", ["--eval", ""])).toBeUndefined();
  expect(runCommand("missing-command-of-create", [])).toBeUndefined();
});
