import { expect, test } from "bun:test";
import { neverTheSame } from "./lead";

test("nothing heard lately comes again", () => {
  const next = neverTheSame();
  const letters = Array.from({ length: 400 }, () => next("letter", 24));
  letters.forEach((one, i) => expect(letters.slice(Math.max(0, i - 10), i)).not.toContain(one));
  expect(new Set(letters).size).toBe(24);
});

test("each mark keeps its own order", () => {
  const next = neverTheSame();
  const lines = Array.from({ length: 60 }, () => {
    next("letter", 24);
    return next("line", 5);
  });
  lines.forEach((one, i) => expect(lines.slice(Math.max(0, i - 2), i)).not.toContain(one));
  expect(Math.max(...lines)).toBeLessThan(5);
});
