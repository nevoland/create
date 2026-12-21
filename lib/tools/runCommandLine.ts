import { spawnSync } from "node:child_process";

/**
 * Runs a command line with the shell in `directory`, its output going to the terminal, or nowhere with `quiet`, and tells whether it succeeded.
 */
export function runCommandLine(
  commandLine: string,
  directory: string,
  quiet = false,
): boolean {
  return (
    spawnSync(commandLine, {
      cwd: directory,
      shell: true,
      stdio: quiet ? "ignore" : "inherit",
    }).status === 0
  );
}
