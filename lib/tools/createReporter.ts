import process from "node:process";

import type { Reporter } from "../types.ts";

/**
 * Returns a reporter that prints information on the standard output, and warnings on the standard error.
 */
export function createReporter(): Reporter {
  return {
    info(line) {
      process.stdout.write(`${line}\n`);
    },
    warn(line) {
      console.warn(line);
    },
  };
}
