import { PLACEHOLDER_PATTERN } from "../constants.ts";
import type { Leftover } from "../types.ts";

/**
 * A line that starts like a marker, such as `// part:name`, which a marker that `applyMarkers` doesn't recognize leaves.
 */
const MARKER_START_PATTERN = /^\s*(?:<!--|\/\/|#|\{\/\*|\/\*)\s*\/?part:/;

/**
 * Returns the placeholders of `text`, such as `{{titel}}`, and its lines that look like markers, with their line number: what a file still holds once set up, when the template has a typo.
 */
export function leftoverList(text: string): Leftover[] {
  if (!text.includes("{{") && !text.includes("part:")) {
    return [];
  }
  return text.split("\n").flatMap((lineText, index) => [
    ...[...lineText.matchAll(PLACEHOLDER_PATTERN)].map(([placeholder]) => ({
      line: index + 1,
      text: placeholder,
    })),
    ...(MARKER_START_PATTERN.test(lineText)
      ? [{ line: index + 1, text: lineText.trim() }]
      : []),
  ]);
}
