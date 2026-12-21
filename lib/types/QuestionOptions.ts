/**
 * The options of the command line once the questions of the template are known.
 */
export interface QuestionOptions {
  /**
   * Path of the file whose answers `--answers` takes, relative to the folder that the command runs in.
   */
  answers?: string;
  /**
   * Commits the project once it's set up, unless `--no-commit` is given.
   */
  commit: boolean;
  /**
   * Answers given as flags, keyed by question name.
   */
  flagMap: Record<string, boolean | string | undefined>;
  /**
   * Takes the default answers rather than asking the questions, and confirms setting up a clone of the template itself.
   */
  yes: boolean;
}
