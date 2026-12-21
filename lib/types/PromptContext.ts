import type { input } from "@inquirer/prompts";

/**
 * The streams that prompts read keys from and write to, the terminal's by default.
 */
export type PromptContext = NonNullable<Parameters<typeof input>[1]>;
