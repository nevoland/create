import { execFileSync } from "node:child_process";

/**
 * Runs a command in `directory`, the current folder by default, and returns its trimmed output, or `undefined` when it fails or prints nothing.
 */
export function runCommand(
  command: string,
  argumentList: readonly string[],
  directory?: string,
): string | undefined {
  try {
    const output = execFileSync(command, argumentList, {
      cwd: directory,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    return output === "" ? undefined : output;
  } catch {
    return undefined;
  }
}
