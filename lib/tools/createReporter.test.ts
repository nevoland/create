import process from "node:process";

import { afterEach, expect, test, vi } from "vitest";

import { createReporter } from "./createReporter.ts";

afterEach(() => {
  vi.restoreAllMocks();
});

test("prints information on the standard output, and warnings on the standard error", () => {
  const write = vi.spyOn(process.stdout, "write").mockReturnValue(true);
  const warn = vi.spyOn(console, "warn").mockReturnValue();
  const reporter = createReporter();
  reporter.info("Cloning");
  reporter.warn("Ignored");
  expect(write.mock.calls).toEqual([["Cloning\n"]]);
  expect(warn.mock.calls).toEqual([["Ignored"]]);
});
