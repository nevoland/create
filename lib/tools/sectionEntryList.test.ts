import { expect, test } from "vitest";

import type { Question } from "../types.ts";
import { sectionEntryList } from "./sectionEntryList.ts";

const LIBRARY = { remove: ["src/"] };
const APPLICATION = { remove: ["lib/"] };
const WITHOUT_TESTS = { remove: ["test/"] };

test("selects the section of the answer of a confirm question", () => {
  const question: Question = {
    false: APPLICATION,
    name: "library",
    true: LIBRARY,
    type: "confirm",
  };
  expect(sectionEntryList(question, true)).toEqual([
    { section: LIBRARY, selected: true },
    { section: APPLICATION, selected: false },
  ]);
  expect(
    sectionEntryList(
      { name: "library", true: LIBRARY, type: "confirm" },
      false,
    ),
  ).toEqual([{ section: LIBRARY, selected: false }]);
});

test("selects the sections of the choices of select and checkbox questions", () => {
  const choices = [
    { false: WITHOUT_TESTS, true: LIBRARY, value: "library" },
    { true: APPLICATION, value: "application" },
  ];
  expect(
    sectionEntryList({ choices, name: "kind", type: "select" }, "application"),
  ).toEqual([
    { section: LIBRARY, selected: false },
    { section: WITHOUT_TESTS, selected: true },
    { section: APPLICATION, selected: true },
  ]);
  expect(
    sectionEntryList({ choices, name: "kind", type: "checkbox" }, ["library"]),
  ).toEqual([
    { section: LIBRARY, selected: true },
    { section: WITHOUT_TESTS, selected: false },
    { section: APPLICATION, selected: false },
  ]);
});

test("finds no section in an input question", () => {
  expect(sectionEntryList({ name: "name", type: "input" }, "name")).toEqual([]);
});
