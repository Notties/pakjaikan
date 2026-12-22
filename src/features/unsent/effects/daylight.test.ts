import { expect, test } from "bun:test";
import { daylight } from "./daylight";

const at = (minutes: number) =>
  daylight(new Date(2026, 0, 1, Math.floor(minutes / 60), minutes % 60));

test("changes gently, and midnight meets midnight", () => {
  for (let minute = 0; minute < 24 * 60; minute++) {
    const now = at(minute);
    const next = at((minute + 1) % (24 * 60));
    for (const part of ["shade", "sky"] as const)
      now[part].forEach((value, i) => {
        expect(Math.abs(value - next[part][i])).toBeLessThan(0.01);
      });
  }
});

test("the air stays light all day", () => {
  for (let minute = 0; minute < 24 * 60; minute += 10)
    expect(Math.min(...at(minute).sky)).toBeGreaterThan(0.94);
});
