import { readFile, readdir, rm, rmdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

import type {
  AnswerMap,
  AppliedChange,
  JsonObject,
  JsonValue,
  Manifest,
} from "../types.ts";
import { allQuestionList } from "./allQuestionList.ts";
import { applyMarkers } from "./applyMarkers.ts";
import { errorMessage } from "./errorMessage.ts";
import { escapeFromPath } from "./escapeFromPath.ts";
import { fillPlaceholders } from "./fillPlaceholders.ts";
import { keepKeyOrder } from "./keepKeyOrder.ts";
import { leftoverList } from "./leftoverList.ts";
import { mergePatch } from "./mergePatch.ts";
import { selectedSectionList } from "./selectedSectionList.ts";
import { trackedFileList } from "./trackedFileList.ts";

/**
 * Number of bytes that tell a binary file, by holding a null byte, as Git does.
 */
const BINARY_SAMPLE_LENGTH = 8000;

interface FileResult {
  original: string;
  path: string;
  text: string;
}

/**
 * Tells whether the entry of a `remove` list, a file or a folder with or without its final slash, covers `path`.
 */
function covers(entry: string, path: string): boolean {
  return (
    path === entry || path.startsWith(entry.endsWith("/") ? entry : `${entry}/`)
  );
}

/**
 * Returns `text`, the content of the JSON file at `path`, changed by `patchList`, in order, with its keys in their order, and written as npm writes `package.json`.
 */
function patchJson(
  text: string,
  patchList: readonly JsonObject[],
  path: string,
): string {
  const value = (() => {
    try {
      return JSON.parse(text) as JsonValue;
    } catch (error) {
      throw new Error(
        `${path} has a patch, but it isn't strict JSON (${errorMessage(error)}): use markers in it instead.`,
        { cause: error },
      );
    }
  })();
  const patched = keepKeyOrder(
    patchList.reduce<JsonValue>(mergePatch, value),
    value,
  );
  return `${JSON.stringify(patched, null, 2)}\n`;
}

/**
 * Returns the folders of `path`, from the deepest one, such as `src/server` and `src` for `src/server/main.ts`.
 */
function folderList(path: string): string[] {
  const folder = dirname(path);
  return folder === "." ? [] : [folder, ...folderList(folder)];
}

/**
 * Deletes the folders of `root` that held the removed files and are now empty, the deepest ones first.
 */
async function removeEmptyFolders(
  root: string,
  removedList: readonly string[],
): Promise<void> {
  const candidateList = [...new Set(removedList.flatMap(folderList))].sort(
    (a, b) => b.split("/").length - a.split("/").length,
  );
  await candidateList.reduce(async (previous, folder) => {
    await previous;
    const path = join(root, folder);
    const entryList = await readdir(path).catch(() => undefined);
    if (entryList?.length === 0) {
      await rmdir(path);
    }
  }, Promise.resolve());
}

/**
 * Sets up the files of the project at `root`, a Git repository, for the answers of `answerMap`. The sections that the answers select delete the files and folders of their `remove` lists, apply their patches to JSON files, in order, and the answers of the confirm questions keep or remove the regions between markers. Then the answers of the input and select questions fill the placeholders. Only the files that Git tracks change, and the text ones among them, and the patches of a file that a section removes don't apply, since the sections of independent answers can meet on a file. Everything is checked before any file changes: an error lists the paths of `remove` lists that match no file, the patches of missing files, and the placeholders and markers left, such as `{{titel}}`. Returns the files changed and removed, relative to `root`.
 */
export async function applyAnswers(
  root: string,
  manifest: Manifest,
  answerMap: Readonly<AnswerMap>,
): Promise<AppliedChange> {
  const sectionList = selectedSectionList(manifest.questions, answerMap);
  const questionList = allQuestionList(manifest.questions);
  const partMap = Object.fromEntries(
    questionList
      .filter(({ type }) => type === "confirm")
      .map(({ name }) => [name, answerMap[name] === true]),
  );
  const valueMap = Object.fromEntries(
    questionList
      .filter(({ type }) => type === "input" || type === "select")
      .flatMap(({ name }) => {
        const answer = answerMap[name];
        return typeof answer === "string" ? [[name, answer]] : [];
      }),
  );
  const trackedList = trackedFileList(root);
  const removeEntryList = sectionList.flatMap(({ remove = [] }) => remove);
  const isRemoved = (path: string) =>
    removeEntryList.some((entry) => covers(entry, path));
  const patchEntryList = sectionList.flatMap(({ patch = {} }) =>
    Object.entries(patch),
  );
  const problemList = [
    ...removeEntryList
      .filter((entry) => !trackedList.some((path) => covers(entry, path)))
      .map(
        (entry) =>
          `"${entry}" is in a remove list, but the template has no such file or folder.`,
      ),
    ...[...new Set(patchEntryList.map(([path]) => path))]
      .filter((path) => !trackedList.includes(path))
      .map(
        (path) => `"${path}" has a patch, but the template has no such file.`,
      ),
  ];
  if (problemList.length > 0) {
    throw new Error(
      `The template doesn't fit these answers:\n${problemList.map((problem) => `  - ${problem}`).join("\n")}`,
    );
  }
  const removedList = trackedList.filter(isRemoved);
  const resultList = await Promise.all(
    trackedList
      .filter((path) => !isRemoved(path))
      .map(async (path): Promise<FileResult | undefined> => {
        const content = await readFile(join(root, path));
        if (content.subarray(0, BINARY_SAMPLE_LENGTH).includes(0)) {
          return undefined;
        }
        const original = content.toString("utf8");
        const patchList = patchEntryList
          .filter(([patchPath]) => patchPath === path)
          .map(([, patch]) => patch);
        const marked = applyMarkers(original, partMap, path);
        const patched =
          patchList.length === 0 ? marked : patchJson(marked, patchList, path);
        return {
          original,
          path,
          text: fillPlaceholders(patched, valueMap, escapeFromPath(path)),
        };
      }),
  );
  const fileList = resultList.filter(
    (result): result is FileResult => result !== undefined,
  );
  const leftoverLineList = fileList.flatMap(({ path, text }) =>
    leftoverList(text).map(
      (leftover) => `  ${path}:${leftover.line}: ${leftover.text}`,
    ),
  );
  if (leftoverLineList.length > 0) {
    throw new Error(
      `The template leaves placeholders or markers that no question answers:\n${leftoverLineList.join("\n")}`,
    );
  }
  const changedList = fileList.filter(
    ({ original, text }) => original !== text,
  );
  await Promise.all([
    ...changedList.map(({ path, text }) => writeFile(join(root, path), text)),
    ...removedList.map((path) => rm(join(root, path), { force: true })),
  ]);
  await removeEmptyFolders(root, removedList);
  return {
    changedList: changedList.map(({ path }) => path),
    removedList,
  };
}
