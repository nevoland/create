import { MAIN_BRANCH } from "../constants.ts";
import { runCommand } from "./runCommand.ts";
import { runGit } from "./runGit.ts";

/**
 * Puts the repository at `root` on its main branch, at the current commit and without upstream, so that a push can't reach the template. With `deleteOther`, deletes the branch it was on, which a clone of another branch of the template starts on.
 */
export function switchToMainBranch(root: string, deleteOther = false): void {
  const branch = runCommand("git", ["branch", "--show-current"], root);
  runGit(root, ["switch", "--quiet", "--force-create", MAIN_BRANCH]);
  // Fails, as it should, when the branch has no upstream
  runCommand("git", ["branch", "--unset-upstream"], root);
  if (deleteOther && branch !== undefined && branch !== MAIN_BRANCH) {
    runGit(root, ["branch", "--quiet", "--delete", "--force", branch]);
  }
}
