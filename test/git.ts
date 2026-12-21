import { execFileSync } from "node:child_process";

/**
 * Runs Git with `argumentList` in `directory` and returns its trimmed output.
 */
export function git(
  directory: string,
  argumentList: readonly string[],
): string {
  return execFileSync("git", argumentList, {
    cwd: directory,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}
