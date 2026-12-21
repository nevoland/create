import type { Section } from "./Section.ts";

/**
 * A section of a question, with whether its answer selects it.
 */
export interface SectionEntry {
  section: Section;
  /**
   * Whether the answer selects the section.
   */
  selected: boolean;
}
