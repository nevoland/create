import { PLACEHOLDER_PATTERN } from "../constants.ts";

/**
 * Returns `text` with each `{{name}}` placeholder whose name `valueMap` holds replaced by its value, passed through `escape`. Other placeholders stay as they are, and so do the expressions of GitHub workflows, such as `${{ github.ref }}`.
 */
export function fillPlaceholders(
  text: string,
  valueMap: Readonly<Record<string, string>>,
  escape: (value: string) => string = (value) => value,
): string {
  return text.replace(PLACEHOLDER_PATTERN, (placeholder, name: string) => {
    const value = valueMap[name];
    return value === undefined ? placeholder : escape(value);
  });
}
