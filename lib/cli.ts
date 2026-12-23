#!/usr/bin/env node
import process from "node:process";

import {
  askQuestion,
  createProject,
  createReporter,
  errorMessage,
  helpText,
  parseGlobalOptions,
  readManifest,
  readVersion,
} from "./tools.ts";

/**
 * Tells whether `error` comes from `parseArgs`, for an unknown option or a missing value.
 */
function isOptionError(error: unknown): boolean {
  const { code } = error as { code?: unknown };
  return typeof code === "string" && code.startsWith("ERR_PARSE_ARGS_");
}

const options = parseGlobalOptions(process.argv.slice(2));
if (options.help) {
  const manifest = await readManifest(process.cwd()).catch(() => undefined);
  process.stdout.write(helpText(await readVersion(), manifest?.questions));
} else if (options.version) {
  process.stdout.write(`${await readVersion()}\n`);
} else {
  try {
    await createProject({
      ask:
        process.stdin.isTTY === true && process.stdout.isTTY === true
          ? askQuestion
          : undefined,
      cwd: process.cwd(),
      directory: options.directory,
      from: options.from,
      optionList: options.optionList,
      ref: options.ref,
      reporter: createReporter(),
      yes: options.yes,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "ExitPromptError") {
      console.error("Cancelled.");
      process.exitCode = 130;
    } else if (isOptionError(error)) {
      console.error(
        `${errorMessage(error)}\nRun npm init @nevoland -- --help for the options.`,
      );
      process.exitCode = 2;
    } else {
      console.error(errorMessage(error));
      process.exitCode = 1;
    }
  }
}
