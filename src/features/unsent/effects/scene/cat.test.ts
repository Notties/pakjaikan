import { expect, test } from "bun:test";
import { stepButterfly } from "./butterfly";
import { type Cat, poke, stepCat } from "./cat";
import { newLife } from "./life";
import { isBlocked, offGrass } from "./place";

const STEP = 1 / 30;

test("left alone for an hour, the cat keeps finding something to do", () => {
  const life = newLife();
  life.awake = true;
  const { cat } = life;
  const did = new Set<Cat["state"]>();
  let state = cat.state;
  let since = 0;
  let longest = 0;
  let through = 0;
  let off = 0;

  for (let i = 0; i < 3600 / STEP; i++) {
    life.time += STEP;
    stepCat(life, STEP);
    stepButterfly(life, STEP);
    // Someone touches it now and then.
    if (i % 1500 === 0) poke(life);
    did.add(cat.state);
    since = cat.state === state ? since + STEP : 0;
    state = cat.state;
    longest = Math.max(longest, since);
    through += isBlocked(cat) ? 1 : 0;
    off = Math.max(off, offGrass(cat));
  }

  expect(through).toBe(0);
  expect(off).toBeLessThan(12);
  expect(longest).toBeLessThan(45);
  for (const one of ["sit", "go", "sniff", "chase", "pounce", "loaf", "belly", "side"] as const)
    expect(did).toContain(one);
});

test("it waits for the drawings of it before it gets up", () => {
  const life = newLife();
  const before = { ...life.cat };
  for (let i = 0; i < 600; i++) stepCat(life, STEP);
  expect(life.cat).toEqual(before);
});
