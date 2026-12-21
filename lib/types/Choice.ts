import type { Section } from "./Section.ts";

/**
 * A choice of a select or checkbox question.
 */
export interface Choice {
  /**
   * Text shown under the choices while this one is highlighted.
   */
  description?: string;
  /**
   * Shows the choice without letting it be selected, along with the reason when it's a string.
   */
  disabled?: boolean | string;
  /**
   * What the project gets when the choice isn't selected.
   */
  false?: Section;
  /**
   * Label of the choice, its value when missing.
   */
  name?: string;
  /**
   * Label shown once the question is answered, its name when missing.
   */
  short?: string;
  /**
   * What the project gets when the choice is selected.
   */
  true?: Section;
  /**
   * Answer that the choice stands for.
   */
  value: string;
}
