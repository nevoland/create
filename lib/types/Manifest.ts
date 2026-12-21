import type { Question } from "./Question.ts";

/**
 * The content of the `template.json` file at the root of a template: the questions that `npm init @nevoland` asks, and what their answers change in the project.
 */
export interface Manifest {
  /**
   * Address of this file's JSON Schema, for editors.
   */
  $schema?: string;
  /**
   * Commands that run in the project once its files are set up, such as `npm install`, before the commands of the selected sections.
   */
  commands?: string[];
  /**
   * The questions, asked in this order, each one's child questions right after it.
   */
  questions: Question[];
}
