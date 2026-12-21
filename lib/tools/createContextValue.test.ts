import { basename } from "node:path";

import { expect, test } from "vitest";

import { createGitRepository } from "../../test/createGitRepository.ts";
import { git } from "../../test/git.ts";
import { createContextValue } from "./createContextValue.ts";

test("finds the folder, and the owner and name of the origin remote", async () => {
  const root = await createGitRepository({});
  const valueOf = createContextValue(root, "git@gitlab.com:my-team/my-lib.git");
  expect(valueOf("folder")).toBe(basename(root));
  expect(valueOf("origin.owner")).toBe("my-team");
  expect(valueOf("origin.name")).toBe("my-lib");
  expect(valueOf("github.description")).toBeUndefined();
  expect(valueOf("unknown")).toBeUndefined();
  const withoutOrigin = createContextValue(root);
  expect(withoutOrigin("origin.owner")).toBeUndefined();
  expect(withoutOrigin("github.description")).toBeUndefined();
});

test("finds the author in Git's configuration", async () => {
  const root = await createGitRepository({});
  expect(createContextValue(root)("git.author")).toBeUndefined();
  git(root, ["config", "user.name", "Ada Lovelace"]);
  expect(createContextValue(root)("git.author")).toBe("Ada Lovelace");
  git(root, ["config", "user.email", "ada@example.com"]);
  const valueOf = createContextValue(root);
  expect(valueOf("git.author")).toBe("Ada Lovelace <ada@example.com>");
  git(root, ["config", "user.name", "Charles Babbage"]);
  expect(valueOf("git.author")).toBe("Ada Lovelace <ada@example.com>");
});
