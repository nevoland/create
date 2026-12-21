import { mkdir, writeFile } from "node:fs/promises";
import process from "node:process";

import { createGenerator } from "ts-json-schema-generator";

const OUTPUT_DIRECTORY = "schemas";

/**
 * Writes the JSON Schema of `template.json` from the `Manifest` type of `lib/types/Manifest.ts` and the types it uses, whose comments become the descriptions that editors show. Objects take no other keys than those of their type, so that editors flag misspelled ones.
 */
async function buildSchemas(): Promise<void> {
  const schema = createGenerator({
    additionalProperties: false,
    expose: "export",
    jsDoc: "extended",
    path: "lib/types/Manifest.ts",
    skipTypeCheck: true,
    sortProps: true,
    topRef: false,
    tsconfig: "tsconfig.json",
    type: "Manifest",
  }).createSchema("Manifest");
  const path = `${OUTPUT_DIRECTORY}/template.json`;
  await mkdir(OUTPUT_DIRECTORY, { recursive: true });
  await writeFile(
    path,
    `${JSON.stringify({ ...schema, title: "@nevoland/create template" }, null, 2)}\n`,
  );
  process.stdout.write(`Wrote ${path}\n`);
}

try {
  await buildSchemas();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
