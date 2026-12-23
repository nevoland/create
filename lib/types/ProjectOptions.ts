import type { Ask } from "./Ask.ts";
import type { Reporter } from "./Reporter.ts";

/**
 * What `createProject` needs, from the command line and the terminal.
 */
export interface ProjectOptions {
  /**
   * Asks a question in the terminal, missing without one.
   */
  ask?: Ask;
  /**
   * Folder that the command runs in.
   */
  cwd: string;
  /**
   * Folder of the new project, relative to `cwd`, where the template is cloned. Without it, `create` sets up the repository that holds `cwd` when it's made from the template, and elsewhere asks for the name of the project, which names its folder.
   */
  directory?: string;
  /**
   * Address of the template, `TEMPLATE_URL` by default.
   */
  from?: string;
  /**
   * The arguments after the folder: options of `create`, and flags that answer the questions of the template.
   */
  optionList: readonly string[];
  /**
   * Branch or tag of the template to clone, its default branch when missing.
   */
  ref?: string;
  reporter: Reporter;
  /**
   * Whether `--yes` is given, known before the options of the template are read, so that the name of a new project, which has no default, isn't asked.
   */
  yes?: boolean;
}
