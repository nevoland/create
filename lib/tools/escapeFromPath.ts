import { extname } from "node:path";

/**
 * Extensions of the files whose placeholders sit in double-quoted strings, such as `"name": "{{name}}"`, where their values need JSON escaping.
 */
const STRING_EXTENSION_LIST = [
  ".cjs",
  ".cts",
  ".js",
  ".json",
  ".jsonc",
  ".jsx",
  ".mjs",
  ".mts",
  ".ts",
  ".tsx",
];

/**
 * Extensions of the files whose placeholders need HTML escaping.
 */
const MARKUP_EXTENSION_LIST = [".htm", ".html", ".svg", ".xml"];

const HTML_ENTITY_MAP: Readonly<Record<string, string>> = {
  '"': "&quot;",
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
};

/**
 * Returns how to escape the values of the placeholders of the file at `path`, after its extension: as in a JSON string for JavaScript, TypeScript and JSON files, as HTML text for markup files, and not at all for others, such as Markdown or YAML files.
 */
export function escapeFromPath(path: string): (value: string) => string {
  const extension = extname(path).toLowerCase();
  if (STRING_EXTENSION_LIST.includes(extension)) {
    return (value) => JSON.stringify(value).slice(1, -1);
  }
  if (MARKUP_EXTENSION_LIST.includes(extension)) {
    return (value) =>
      value.replace(/["&<>]/g, (character) => HTML_ENTITY_MAP[character] ?? "");
  }
  return (value) => value;
}
