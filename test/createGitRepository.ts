import { createTempDirectory } from "./createTempDirectory.ts";
import { git } from "./git.ts";

/**
 * Creates a temporary Git repository holding the given files, keyed by relative path, committed on its main branch, and returns its path.
 */
export async function createGitRepository(
  fileMap: Record<string, unknown>,
  message = "Initial commit",
): Promise<string> {
  const directory = await createTempDirectory(fileMap);
  git(directory, ["init", "--quiet", "--initial-branch=main"]);
  git(directory, ["add", "--all"]);
  git(directory, ["commit", "--quiet", "--allow-empty", "--message", message]);
  return directory;
}
