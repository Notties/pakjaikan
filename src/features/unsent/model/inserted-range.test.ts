import { expect, test } from "bun:test";
import { insertedRange } from "./inserted-range";

test.each([
  ["", "a", [0, 1]],
  ["ab", "abc", [2, 3]],
  ["ac", "abc", [1, 2]],
  ["aa", "aaa", [2, 3]],
  ["ที", "ที่", [2, 3]],
  ["one two", "one 💌 two", [4, 7]],
] as const)("finds what was added to %p in %p", (before, after, range) => {
  expect(insertedRange(before, after)).toEqual([...range]);
});

test.each([
  ["abc", "ab"],
  ["abc", "ac"],
  ["abc", ""],
  ["same", "same"],
])("finds nothing added from %p to %p", (before, after) => {
  const [from, to] = insertedRange(before, after);
  expect(to).toBe(from);
});
