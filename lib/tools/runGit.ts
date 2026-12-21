import { execFileSync } from "node:child_process";

import { errorMessage } from "./errorMessage.ts";

/**
 * Runs Git with `argumentList` in `directory`, and returns its output without the line breaks around it. Throws an error that quotes what Git printed when it fails.
 */
export function runGit(
  directory: string,
  argumentList: readonly string[],
): string {
  try {
    return execFileSync("git", argumentList, {
      cwd: directory,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).replace(/^\n+|\n+$/g, "");
  } catch (error) {
    const { stderr } = error as { stderr?: unknown };
    const detail =
      typeof stderr === "string" && stderr.trim() !== ""
        ? stderr.trim()
        : errorMessage(error);
    throw new Error(`git ${argumentList.join(" ")} failed: ${detail}`);
  }
}
