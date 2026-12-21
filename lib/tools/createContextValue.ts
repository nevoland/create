import { basename } from "node:path";

import { parseRepository } from "./parseRepository.ts";
import { runCommand } from "./runCommand.ts";

/**
 * Returns the name and email address of Git's configuration in `root`, as in `Name <name@example.com>`, or the name alone without an email address.
 */
function gitAuthor(root: string): string | undefined {
  const userName = runCommand("git", ["config", "user.name"], root);
  if (userName === undefined) {
    return undefined;
  }
  const email = runCommand("git", ["config", "user.email"], root);
  return email === undefined ? userName : `${userName} <${email}>`;
}

/**
 * Returns the values that `create` finds itself for the placeholders of the defaults, each one found when first asked for, or `undefined` when it has none:
 * - `folder`: the name of the folder `root`
 * - `origin.owner` and `origin.name`: the owner and name of the repository of `originUrl`, the project's `origin` remote
 * - `git.author`: the name and email address of Git's configuration
 * - `github.description`: the description of the repository of `originUrl` on GitHub, which the GitHub CLI reads
 */
export function createContextValue(
  root: string,
  originUrl?: string,
): (name: string) => string | undefined {
  const repository =
    originUrl === undefined ? undefined : parseRepository(originUrl);
  const [owner, name] = repository?.split("/") ?? [];
  const finderMap: Readonly<Record<string, () => string | undefined>> = {
    folder: () => basename(root),
    "git.author": () => gitAuthor(root),
    "github.description": () =>
      repository !== undefined && /github\.com[/:]/.test(originUrl ?? "")
        ? runCommand(
            "gh",
            [
              "repo",
              "view",
              repository,
              "--json",
              "description",
              "--jq",
              ".description",
            ],
            root,
          )
        : undefined,
    "origin.name": () => name,
    "origin.owner": () => owner,
  };
  const valueMap = new Map<string, string | undefined>();
  return (key) => {
    if (!valueMap.has(key)) {
      valueMap.set(key, finderMap[key]?.());
    }
    return valueMap.get(key);
  };
}
