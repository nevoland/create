/**
 * The options of the command line that `create` reads before the template, which tells the other ones.
 */
export interface GlobalOptions {
  /**
   * Folder of the new project, the first argument unless it's an option.
   */
  directory?: string;
  /**
   * Address of the template to clone.
   */
  from?: string;
  help: boolean;
  /**
   * The arguments after the folder, whose options `parseQuestionOptions` reads once the questions are known.
   */
  optionList: string[];
  /**
   * Branch or tag of the template to clone.
   */
  ref?: string;
  version: boolean;
  /**
   * Takes the default answers rather than asking, with `--yes` or `-y`.
   */
  yes: boolean;
}
