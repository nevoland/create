import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { MANIFEST_PATH } from "../constants.ts";
import type { Manifest } from "../types.ts";
import { checkManifest } from "./checkManifest.ts";
import { errorMessage } from "./errorMessage.ts";

/**
 * Returns the manifest of the template at `root`, its `template.json` file, once checked.
 */
export async function readManifest(root: string): Promise<Manifest> {
  const path = join(root, MANIFEST_PATH);
  const text = await readFile(path, "utf8").catch(() => undefined);
  if (text === undefined) {
    throw new Error(
      `${root} has no ${MANIFEST_PATH}, so it's neither the template nor a repository made from it.`,
    );
  }
  const value = (() => {
    try {
      return JSON.parse(text) as unknown;
    } catch (error) {
      throw new Error(`${path} isn't valid JSON: ${errorMessage(error)}`, {
        cause: error,
      });
    }
  })();
  return checkManifest(value, path);
}
