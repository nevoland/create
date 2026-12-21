import type { Choice } from "./Choice.ts";

/**
 * A choice of a checkbox question.
 */
export interface CheckboxChoice extends Choice {
  /**
   * Selects the choice at first.
   */
  checked?: boolean;
  /**
   * Label shown while the choice is selected, its name when missing.
   */
  checkedName?: string;
}
