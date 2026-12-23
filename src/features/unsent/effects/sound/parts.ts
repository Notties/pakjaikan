import { between, clamp } from "../math";
import { makeLead } from "./lead";
import { RATE } from "./rate";

/**
 * Everything that sounds is made here from tones and noise, so nothing is
 * downloaded. It is made in small steps, between which the page can move.
 */
const STEP = 12_000;

export const hertz = (pitch: number) => 440 * 2 ** ((pitch - 69) / 12);

const newBuffer = (channels: number, seconds: number) =>
  new AudioBuffer({
    numberOfChannels: channels,
    length: Math.ceil(RATE * seconds),
    sampleRate: RATE,
  });

/** Runs `each` for every sample, and lets the page breathe now and then. */
async function slowly(length: number, each: (i: number) => void) {
  for (let from = 0; from < length; from += STEP) {
    const to = Math.min(length, from + STEP);
    for (let i = from; i < to; i++) each(i);
    await new Promise((resolve) => setTimeout(resolve));
  }
}

/** The echo of a soft room. Its tail loses brightness as it fades. */
async function makeRoom() {
  const buffer = newBuffer(2, 3);
  const early = RATE * 0.022;
  for (const channel of [0, 1]) {
    const data = buffer.getChannelData(channel);
    let low = 0;
    let lower = 0;
    await slowly(data.length, (i) => {
      const at = i / data.length;
      const open = 0.34 * (1 - at) ** 2 + 0.035;
      low += open * (Math.random() * 2 - 1 - low);
      lower += open * (low - lower);
      data[i] = lower * Math.exp(-5.6 * at) * clamp((i - early) / (RATE * 0.05));
    });
  }
  return buffer;
}

/** Noise for the wind, stronger low down. Its end runs into its beginning. */
async function makeNoise() {
  const buffer = newBuffer(2, 11);
  const blend = Math.ceil(RATE * 0.7);
  for (const channel of [0, 1]) {
    const data = buffer.getChannelData(channel);
    const end = new Float32Array(blend);
    let a = 0;
    let b = 0;
    let c = 0;
    await slowly(data.length + blend, (i) => {
      const white = Math.random() * 2 - 1;
      a = 0.997 * a + white * 0.029;
      b = 0.963 * b + white * 0.075;
      c = 0.57 * c + white * 0.15;
      const value = (a + b + c + white * 0.05) * 0.9;
      if (i < data.length) data[i] = value;
      else end[i - data.length] = value;
    });
    for (let i = 0; i < blend; i++)
      data[i] = data[i] * Math.sqrt(i / blend) + end[i] * Math.sqrt(1 - i / blend);
  }
  return buffer;
}

/** One cricket far off: small bursts of a high tone, then a rest. */
function makeCricket(tone: number) {
  const buffer = newBuffer(1, 9.3);
  const data = buffer.getChannelData(0);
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
  return buffer;
}

/* --- Notes ----------------------------------------------------------------- */

interface Overtone {
  ratio: number;
  loud: number;
  /** Seconds until it has mostly gone. */
  rings: number;
}

interface Strike {
  seconds: number;
  /** Seconds the hammer takes to press the string. */
  soft: number;
  /** How much of the felt can be heard. */
  felt: number;
  overtones: Overtone[];
}

const piano = (pitch: number): Strike => {
  const base = hertz(pitch);
  return {
    seconds: pitch < 50 ? 6.5 : 5,
    soft: pitch < 60 ? 0.014 : 0.009,
    felt: 0.1,
    overtones: Array.from({ length: 11 }, (_, i) => {
      const n = i + 1;
      const dull = (1 + (base / 950) ** 2) ** 0.8 / (1 + ((n * base) / 950) ** 2);
      return {
        ratio: n * Math.sqrt(1 + 0.00035 * n * n),
        loud: (0.62 / n ** 1.15) * dull,
        rings: (4.6 * (261 / base) ** 0.45) / (1 + 0.42 * i),
      };
    }),
  };
};

const musicBox = (pitch: number): Strike => {
  const high = clamp((pitch - 60) / 24);
  return {
    seconds: 3.6,
    soft: 0.004,
    felt: 0.05,
    overtones: [
      { ratio: 1, loud: 0.6, rings: 2.6 - high },
      { ratio: 2.005, loud: 0.09, rings: 1.3 },
      { ratio: 3.98, loud: 0.05 * (1 - high * 0.6), rings: 0.5 },
      { ratio: 6.27, loud: 0.028 * (1 - high), rings: 0.18 },
    ],
  };
};

/** Plays one note into a buffer. The browser does this away from the page. */
function strike(pitch: number, { seconds, soft, felt, overtones }: Strike) {
  const context = new OfflineAudioContext(1, Math.ceil(RATE * seconds), RATE);
  const end = new GainNode(context, { gain: 1 });
  end.gain.setValueAtTime(1, seconds - 0.8);
  end.gain.linearRampToValueAtTime(0, seconds - 0.01);
  end.connect(context.destination);

  for (const { ratio, loud, rings } of overtones) {
    const frequency = hertz(pitch) * ratio;
    if (frequency > 9000 || loud < 0.0008) continue;
    // Two strings a hair apart, so the note breathes as it fades.
    for (const [apart, share] of [[-0.12, 0.72], [0.25, 0.28]]) {
      const tone = new OscillatorNode(context, {
        frequency: frequency + apart * Math.sqrt(ratio),
      });
      const level = new GainNode(context, { gain: 0 });
      const { gain } = level;
      gain.setValueAtTime(0, 0);
      gain.linearRampToValueAtTime(loud * share, soft);
      gain.setTargetAtTime(loud * share * 0.4, soft, rings * 0.22);
      gain.setTargetAtTime(0, soft + rings * 0.55, rings * 0.55);
      tone.connect(level).connect(end);
      tone.start();
    }
  }

  const hammer = newBuffer(1, 0.09);
  const data = hammer.getChannelData(0);
  for (let i = 0; i < data.length; i++)
    data[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / data.length) ** 2;
  const press = new AudioBufferSourceNode(context, { buffer: hammer });
  press
    .connect(new BiquadFilterNode(context, { type: "lowpass", frequency: 420 }))
    .connect(new GainNode(context, { gain: felt }))
    .connect(end);
  press.start();
  return context.startRendering();
}

export type Instrument = { pitch: number; buffer: AudioBuffer }[];

/** Every fourth note is made. Those between are played a little faster or slower. */
async function makeInstrument(from: number, to: number, how: (pitch: number) => Strike) {
  const made: Instrument = [];
  for (let pitch = from; pitch <= to; pitch += 4)
    made.push({ pitch, buffer: await strike(pitch, how(pitch)) });
  return made;
}

async function makeParts() {
  const noise = await makeNoise();
  const room = await makeRoom();
  return {
    noise,
    room,
    lead: await makeLead(),
    crickets: [makeCricket(3900), makeCricket(4350)] as const,
    piano: await makeInstrument(30, 78, piano),
    musicBox: await makeInstrument(58, 94, musicBox),
  };
}

export type Parts = Awaited<ReturnType<typeof makeParts>>;

let parts: Promise<Parts> | null = null;

/** Makes everything once. Call it early, so that sound can start at once. */
export const prepareSound = () => (parts ??= makeParts());
