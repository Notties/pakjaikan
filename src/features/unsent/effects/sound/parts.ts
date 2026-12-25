import { clamp } from "../math";
import { RATE } from "./rate";
import type { Samples } from "./samples";

/**
 * Everything that sounds is made here from tones and noise, so nothing is
 * downloaded.
 */
export const hertz = (pitch: number) => 440 * 2 ** ((pitch - 69) / 12);

const newBuffer = (channels: number, seconds: number) =>
  new AudioBuffer({
    numberOfChannels: channels,
    length: Math.ceil(RATE * seconds),
    sampleRate: RATE,
  });

function toBuffer(...channels: Float32Array<ArrayBuffer>[]) {
  const buffer = new AudioBuffer({
    numberOfChannels: channels.length,
    length: channels[0].length,
    sampleRate: RATE,
  });
  channels.forEach((data, i) => buffer.copyToChannel(data, i));
  return buffer;
}

/** Away from the page, which has a drawing to move. */
function askWorker() {
  return new Promise<Samples>((resolve, reject) => {
    const worker = new Worker(new URL("./samples.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = ({ data }: MessageEvent<Samples>) => {
      resolve(data);
      worker.terminate();
    };
    worker.onerror = () => {
      reject(new Error("The sound worker did not start"));
      worker.terminate();
    };
  });
}

/** Where a worker is not allowed, the page makes them and waits for a moment. */
const getSamples = () => askWorker().catch(async () => (await import("./samples")).makeSamples());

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
  const pitches = Array.from({ length: Math.floor((to - from) / 4) + 1 }, (_, i) => from + i * 4);
  return Promise.all(
    pitches.map(async (pitch) => ({ pitch, buffer: await strike(pitch, how(pitch)) })),
  );
}

async function makeParts() {
  const [{ lead, noise, room, crickets }, pianoNotes, musicBoxNotes] = await Promise.all([
    getSamples(),
    makeInstrument(30, 78, piano),
    makeInstrument(58, 94, musicBox),
  ]);
  const each = (marks: Float32Array<ArrayBuffer>[]) => marks.map((mark) => toBuffer(mark));
  return {
    noise: toBuffer(...noise),
    room: toBuffer(...room),
    crickets: each(crickets),
    lead: {
      letter: each(lead.letter),
      space: each(lead.space),
      line: each(lead.line),
      erase: each(lead.erase),
    },
    piano: pianoNotes,
    musicBox: musicBoxNotes,
  };
}

export type Parts = Awaited<ReturnType<typeof makeParts>>;

let parts: Promise<Parts> | null = null;

/** Makes everything once. Call it early, so that sound can start at once. */
export const prepareSound = () => (parts ??= makeParts());
