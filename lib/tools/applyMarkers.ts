/**
 * A marker line: `part:name` opens a region and `/part:name` closes it, with `!` before the name for a region that stands for the answer no, alone in a comment on its own line: an HTML comment, such as `<!-- part:name -->`, a line comment, such as `// part:name` or `# part:name`, or a block comment of CSS or JSX, closed on the same line.
 */
const MARKER_PATTERN =
  /^\s*(?:<!--|\/\/|#|\{\/\*|\/\*)\s*(\/?)part:(!?)([a-zA-Z][\w-]*)\s*(?:-->|\*\/\}|\*\/)?\s*$/;

interface Region {
  kept: boolean;
  /**
   * The marker as written, without its slash, such as `part:!server`.
   */
  label: string;
  lineNumber: number;
}

interface MarkerState {
  lineList: string[];
  regionList: Region[];
}

/**
 * Returns `text` without its marker lines, and without the lines of the regions that the answers of `partMap`, keyed by question name, remove: a `part:name` region stays when the answer to `name` is yes, and a `part:!name` region when it is no. Regions can nest. Throws, with `path` and the line number, when a marker names no question of `partMap` or doesn't pair with another one.
 */
export function applyMarkers(
  text: string,
  partMap: Readonly<Record<string, boolean>>,
  path: string,
): string {
  if (!text.includes("part:")) {
    return text;
  }
  const { lineList, regionList } = text.split("\n").reduce<MarkerState>(
    (state, line, index) => {
      const lineNumber = index + 1;
      const match = MARKER_PATTERN.exec(line);
      if (match == null) {
        if (state.regionList.every(({ kept }) => kept)) {
          state.lineList.push(line);
        }
        return state;
      }
      const [, slash = "", negation = "", name = ""] = match;
      const label = `part:${negation}${name}`;
      const answer = partMap[name];
      if (answer === undefined) {
        throw new Error(
          `${path}:${lineNumber}: "${slash}${label}" names no confirm question.`,
        );
      }
      if (slash === "") {
        state.regionList.push({
          kept: negation === "" ? answer : !answer,
          label,
          lineNumber,
        });
        return state;
      }
      const region = state.regionList.pop();
      if (region === undefined) {
        throw new Error(`${path}:${lineNumber}: "/${label}" closes no region.`);
      }
      if (region.label !== label) {
        throw new Error(
          `${path}:${lineNumber}: "/${label}" doesn't close "${region.label}" of line ${region.lineNumber}.`,
        );
      }
      return state;
    },
    { lineList: [], regionList: [] },
  );
  const [unclosed] = regionList.slice(-1);
  if (unclosed !== undefined) {
    throw new Error(
      `${path}:${unclosed.lineNumber}: "${unclosed.label}" is never closed.`,
    );
  }
  return lineList.join("\n");
}
