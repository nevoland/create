import { runGit } from "./runGit.ts";

/**
 * Returns the paths of the files that Git tracks in the repository at `root`, relative to it.
 */
export function trackedFileList(root: string): string[] {
  return runGit(root, ["ls-files", "-z"])
    .split("\0")
    .filter((path) => path !== "");
}
