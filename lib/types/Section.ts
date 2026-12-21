import type { JsonObject } from "./JsonObject.ts";
import type { Question } from "./Question.ts";

/**
 * What an answer changes in the project, applied when its confirm question gets the answer it stands for, or when its choice is selected, or not. The sections of child questions apply before their parent's.
 */
export interface Section {
  /**
   * Commands that run in the project after the top-level commands, such as `npm run build:doc`.
   */
  commands?: string[];
  /**
   * Changes to JSON files that can't hold markers, such as `package.json`, keyed by path: each one is a JSON Merge Patch (RFC 7386), in which `null` deletes a key and any other value sets it, merging objects. Its strings may hold placeholders.
   */
  patch?: Record<string, JsonObject>;
  /**
   * Child questions, asked right after their parent when this section applies, and otherwise answered without being asked: no for a confirm question, no choice for a select or checkbox question, and its default for an input question.
   */
  questions?: Question[];
  /**
   * Paths of the files and folders to delete, relative to the root of the project, such as `src/server/` or `.env`.
   */
  remove?: string[];
}
