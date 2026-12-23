import { parseArgs } from "node:util";

import { OPTION_MAP } from "../constants.ts";
import type { GlobalOptions } from "../types.ts";

/**
 * Returns the options of the command line that `create` reads before the template: the folder of the new project, its first argument unless it's an option, the template's address and branch or tag, `--yes`, `--help` and `--version`. Options that it doesn't know, which answer the questions of the template, are left for `parseQuestionOptions`, which also tells their errors.
 */
export function parseGlobalOptions(
  argumentList: readonly string[],
): GlobalOptions {
  const [first] = argumentList;
  const directory =
    first !== undefined && !first.startsWith("-") ? first : undefined;
  const optionList = argumentList.slice(directory === undefined ? 0 : 1);
  const { values } = parseArgs({
    allowPositionals: true,
    args: optionList,
    options: OPTION_MAP,
    strict: false,
  });
  return {
    directory,
    from: typeof values.from === "string" ? values.from : undefined,
    help: values.help === true,
    optionList,
    ref: typeof values.ref === "string" ? values.ref : undefined,
    version: values.version === true,
    yes: values.yes === true,
  };
}
