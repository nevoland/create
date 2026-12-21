/**
 * The keys that every question has, whatever its type.
 */
export interface QuestionBase {
  /**
   * Prompt that asks the question. Without it, the question is never asked, has no flag, and takes its default.
   */
  message?: string;
  /**
   * Identifier of the answer, unique among all the questions. It names the flag that answers the question, such as `--name my-lib`, or `--server` and `--no-server` for a confirm question.
   *
   * @pattern ^[a-zA-Z][a-zA-Z0-9_-]*$
   */
  name: string;
}
