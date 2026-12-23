import { expect, test } from "vitest";

import { parseGlobalOptions } from "./parseGlobalOptions.ts";

test("takes the folder from the first argument, and the options of create from the others", () => {
  expect(
    parseGlobalOptions([
      "my-lib",
      "--name",
      "lib",
      "--from",
      "../template",
      "--ref",
      "v1.0.0",
      "--no-client",
      "--yes",
    ]),
  ).toEqual({
    directory: "my-lib",
    from: "../template",
    help: false,
    optionList: [
      "--name",
      "lib",
      "--from",
      "../template",
      "--ref",
      "v1.0.0",
      "--no-client",
      "--yes",
    ],
    ref: "v1.0.0",
    version: false,
    yes: true,
  });
});

test("finds no folder when the first argument is an option", () => {
  expect(parseGlobalOptions(["--yes", "my-lib"])).toMatchObject({
    directory: undefined,
    optionList: ["--yes", "my-lib"],
  });
  expect(parseGlobalOptions([])).toEqual({
    directory: undefined,
    from: undefined,
    help: false,
    optionList: [],
    ref: undefined,
    version: false,
    yes: false,
  });
});

test("reads --help, --version and --yes", () => {
  expect(parseGlobalOptions(["-h"]).help).toBe(true);
  expect(parseGlobalOptions(["my-lib", "--help"]).help).toBe(true);
  expect(parseGlobalOptions(["--version"]).version).toBe(true);
  expect(parseGlobalOptions(["-y"]).yes).toBe(true);
  expect(parseGlobalOptions(["my-lib", "--name", "lib", "--yes"]).yes).toBe(
    true,
  );
});
