import { between, clamp } from "../math";
import { makeLead } from "./lead";
import { RATE } from "./rate";

/**
 * Wind, echo, crickets and pencil, as plain numbers. Nothing here needs the
 * page, so a worker can make it while the page draws.
 */
const seconds = (length: number) => new Float32Array(Math.ceil(RATE * length));

function bothEars(length: number, fill: (data: Float32Array) => void) {
  const ears = [seconds(length), seconds(length)];
  ears.forEach(fill);
  return ears;
}

/** The echo of a soft room. Its tail loses brightness as it fades. */
function makeRoom() {
  const early = RATE * 0.022;
  return bothEars(3, (data) => {
    let low = 0;
    let lower = 0;
    for (let i = 0; i < data.length; i++) {
      const at = i / data.length;
      const open = 0.34 * (1 - at) ** 2 + 0.035;
      low += open * (Math.random() * 2 - 1 - low);
      lower += open * (low - lower);
      data[i] = lower * Math.exp(-5.6 * at) * clamp((i - early) / (RATE * 0.05));
    }
  });
}

/** Noise for the wind, stronger low down. Its end runs into its beginning. */
function makeNoise() {
  const blend = Math.ceil(RATE * 0.7);
  return bothEars(11, (data) => {
    const end = new Float32Array(blend);
    let a = 0;
    let b = 0;
    let c = 0;
    for (let i = 0; i < data.length + blend; i++) {
      const white = Math.random() * 2 - 1;
      a = 0.997 * a + white * 0.029;
      b = 0.963 * b + white * 0.075;
      c = 0.57 * c + white * 0.15;
      const value = (a + b + c + white * 0.05) * 0.9;
      if (i < data.length) data[i] = value;
      else end[i - data.length] = value;
    }
    for (let i = 0; i < blend; i++)
      data[i] = data[i] * Math.sqrt(i / blend) + end[i] * Math.sqrt(1 - i / blend);
  });
}

/** One cricket far off: small bursts of a high tone, then a rest. */
function makeCricket(tone: number) {
  const data = seconds(9.3);
  const length = Math.floor(RATE * 0.032);
  for (let start = 0.2; start < 8.6; start += between(0.62, 0.74)) {
    if (Math.random() < 0.13) continue;
    const loud = between(0.6, 1);
    for (let pulse = 0; pulse < 3; pulse++) {
      const from = Math.floor((start + pulse * 0.046) * RATE);
      for (let i = 0; i < length; i++)
        data[from + i] +=
          loud *
          Math.sin((2 * Math.PI * tone * i) / RATE) *
          Math.sin((Math.PI * i) / length) ** 2;
    }
  }
  return data;
}

export const makeSamples = () => ({
  lead: makeLead(),
  noise: makeNoise(),
  room: makeRoom(),
  crickets: [makeCricket(3900), makeCricket(4350)],
});

export type Samples = ReturnType<typeof makeSamples>;
