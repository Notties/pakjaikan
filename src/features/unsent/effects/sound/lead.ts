import { between } from "../math";
import { RATE } from "./rate";

/** What the hand did. Never which letter it was. */
export type Mark = "letter" | "space" | "line" | "erase";

/** One line drawn on paper. The faster the hand, the higher and louder it is. */
interface Stroke {
  /** Seconds. */
  at: number;
  lasts: number;
  loud: number;
  /** Where it sounds when the hand is slow, and when it is fast. */
  slow: number;
  fast: number;
  /** How far around that. The higher, the more it is only air. */
  wide: number;
  /** How much the grain of the paper is felt, and how fine it is. */
  rough: number;
  grain: number;
  /** The small knock as the tip lands. */
  lands: number;
}

const LOUD = 0.1;
/** Seconds over which one stroke is made as loud as the next. */
const HEARD_OVER = 0.05;

function draw(strokes: readonly Stroke[]) {
  const seconds = Math.max(...strokes.map(({ at, lasts }) => at + lasts)) + 0.05;
  const data = new Float32Array(Math.ceil(seconds * RATE));

  for (const { at, lasts, loud, slow, fast, wide, rough, grain, lands } of strokes) {
    const start = Math.round(at * RATE);
    const length = Math.min(Math.round(lasts * RATE), data.length - start);
    // Fastest somewhere near the middle, and never quite steady.
    const top = between(0.3, 0.6);
    const shake = 2 * Math.PI * between(9, 17);
    const phase = between(0, 6);
    const follow = 1 - Math.exp((-2 * Math.PI * grain) / RATE);
    let low = 0;
    let band = 0;
    let fibre = 0;
    let bump = 0;
    for (let i = 0; i < length; i++) {
      const along = i / length;
      const near = along < top ? along / top : (1 - along) / (1 - top);
      const speed =
        Math.sin((near * Math.PI) / 2) * (0.86 + 0.14 * Math.sin((i / RATE) * shake + phase));
      const open = 2 * Math.sin((Math.PI * (slow + (fast - slow) * speed)) / RATE);
      low += open * band;
      band += open * (Math.random() * 2 - 1 - low - wide * band);
      // Fibres pass under the tip, so it trembles a little.
      fibre += follow * (Math.random() * 2 - 1 - fibre);
      bump += follow * (fibre - bump);
      const paper = 1 - rough + rough * Math.min(2.4, (Math.abs(bump) * 3.3) / Math.sqrt(follow));
      data[start + i] += band * Math.sqrt(wide) * speed ** 1.4 * paper * loud;
    }
    const knock = (2 * Math.PI * between(300, 480)) / RATE;
    for (let i = 0; lands && i < 900 && start + i < data.length; i++)
      data[start + i] +=
        Math.sin(i * knock) * Math.exp(-i / 190) * Math.min(1, i / 40) * lands * loud;
  }

  const over = RATE * HEARD_OVER;
  let sum = 0;
  let most = 0;
  for (let i = 0; i < data.length; i++) {
    sum += data[i] ** 2 - (i >= over ? data[i - over] ** 2 : 0);
    most = Math.max(most, sum);
  }
  const level = LOUD / Math.sqrt(most / over || 1);
  const buffer = new AudioBuffer({ length: data.length, sampleRate: RATE });
  buffer.copyToChannel(data.map((value) => value * level), 0);
  return buffer;
}

/** Strokes one after another, with the pencil in the air for `rest` seconds between. */
function row(count: number, rest: () => number, make: (i: number) => Omit<Stroke, "at">) {
  let at = 0.002;
  return Array.from({ length: count }, (_, i) => {
    const stroke = { ...make(i), at };
    at += stroke.lasts + rest();
    return stroke;
  });
}

const oneOrTwo = () => (Math.random() < 0.5 ? 1 : 2);

/** Thick, dark lead that glides. */
const letter = () =>
  row(oneOrTwo(), () => between(0.012, 0.035), () => ({
    lasts: between(0.09, 0.19), loud: between(0.6, 1),
    slow: between(500, 700), fast: between(1300, 2000), wide: 1.15,
    rough: 0.5, grain: 130, lands: 0.05,
  }));

/** The side of the hand moves over to the next word, or all the way back. */
const hand = (from: number, to: number) => () =>
  row(1, () => 0, () => ({
    lasts: between(from, to), loud: 1,
    slow: 260, fast: between(600, 850), wide: 1.5,
    rough: 0.25, grain: 24, lands: 0,
  }));

/** A rubber, back and forth. */
const rub = () =>
  row(2 + oneOrTwo(), () => between(-0.008, 0), (i) => ({
    lasts: between(0.06, 0.09), loud: i % 2 ? 0.7 : 1,
    slow: 380, fast: between(800, 1150), wide: 0.9,
    rough: 0.35, grain: 70, lands: 0,
  }));

/** Many of each, so that nobody hears the same one again soon. */
const MARKS: Record<Mark, readonly [count: number, strokes: () => Stroke[]]> = {
  letter: [24, letter],
  space: [6, hand(0.1, 0.16)],
  line: [5, hand(0.34, 0.5)],
  erase: [6, rub],
};

export type Lead = Record<Mark, AudioBuffer[]>;

export async function makeLead() {
  const lead: Lead = { letter: [], space: [], line: [], erase: [] };
  for (const mark of Object.keys(MARKS) as Mark[]) {
    const [count, strokes] = MARKS[mark];
    while (lead[mark].length < count) {
      lead[mark].push(draw(strokes()));
      // The page can move in between.
      await new Promise((resolve) => setTimeout(resolve));
    }
  }
  return lead;
}

/** Picks one at random, but none of those heard last. */
export function neverTheSame() {
  const heard: Partial<Record<Mark, number[]>> = {};
  return (mark: Mark, count: number) => {
    const last = heard[mark] ?? [];
    const others = Array.from({ length: count }, (_, i) => i).filter((i) => !last.includes(i));
    const next = others[Math.floor(Math.random() * others.length)];
    heard[mark] = [next, ...last].slice(0, Math.min(10, Math.floor(count / 2)));
    return next;
  };
}
