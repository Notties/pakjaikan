import { create } from "zustand";

/**
 * Wind made from noise in the browser. Nothing is downloaded, and it is silent
 * until someone turns it on.
 */

const LOUDNESS = 0.5;
const LOW = 260;
const LOOP_SECONDS = 8;

interface Wind {
  context: AudioContext;
  volume: GainNode;
  low: BiquadFilterNode;
  air: BiquadFilterNode;
}

let wind: Wind | null = null;

export const useWind = create<{ on: boolean }>()(() => ({ on: false }));

/** Brown noise whose end runs into its start, so the loop cannot be heard. */
function fillWithNoise(data: Float32Array, overlap: number) {
  const raw = new Float32Array(data.length + overlap);
  let value = 0;
  for (let i = 0; i < raw.length; i++) {
    value = (value + 0.022 * (Math.random() * 2 - 1)) / 1.022;
    raw[i] = value * 3.2;
  }
  for (let i = 0; i < data.length; i++) {
    const k = Math.min(1, i / overlap);
    data[i] =
      k < 1
        ? raw[i] * Math.sqrt(k) + raw[data.length + i] * Math.sqrt(1 - k)
        : raw[i];
  }
}

function build(): Wind {
  const context = new AudioContext();
  const { sampleRate } = context;
  const noise = context.createBuffer(2, sampleRate * LOOP_SECONDS, sampleRate);
  for (let channel = 0; channel < 2; channel++)
    fillWithNoise(noise.getChannelData(channel), sampleRate);

  const source = context.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  const volume = new GainNode(context, { gain: 0 });
  volume.connect(context.destination);

  const layer = (type: BiquadFilterType, frequency: number, Q: number, gain: number) => {
    const filter = new BiquadFilterNode(context, { type, frequency, Q });
    const level = new GainNode(context, { gain });
    source.connect(filter).connect(level).connect(volume);
    return { filter, level };
  };
  const low = layer("lowpass", LOW, 0.3, 0.75);
  const air = layer("bandpass", 620, 0.7, 1.5);

  const sway = (frequency: number, param: AudioParam, amount: number) => {
    const wave = new OscillatorNode(context, { frequency });
    wave.connect(new GainNode(context, { gain: amount })).connect(param);
    wave.start();
  };
  // The first keeps time with the fog's breath.
  sway(1 / 9, air.level.gain, 0.32);
  sway(0.043, air.filter.frequency, 190);
  sway(0.071, low.level.gain, 0.2);
  source.start();

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) void context.suspend();
    else if (useWind.getState().on) void context.resume();
  });
  return { context, volume, low: low.filter, air: air.filter };
}

/** Call from a press: browsers refuse sound that nobody asked for. */
export function toggleWind() {
  const on = !useWind.getState().on;
  try {
    wind ??= build();
    if (on) void wind.context.resume();
    const now = wind.context.currentTime;
    wind.volume.gain.cancelScheduledValues(now);
    wind.volume.gain.setTargetAtTime(on ? LOUDNESS : 0, now, on ? 0.9 : 0.35);
    useWind.setState({ on });
  } catch {
    useWind.setState({ on: false });
  }
}

/** The wind rises a little while the button is held. */
export function pressWind(amount: number) {
  if (!wind || !useWind.getState().on) return;
  const now = wind.context.currentTime;
  wind.air.Q.setTargetAtTime(0.7 + amount * 0.9, now, 0.12);
  wind.low.frequency.setTargetAtTime(LOW + amount * 420, now, 0.15);
}

/** One long gust as the letter goes. */
export function gust() {
  if (!wind || !useWind.getState().on) return;
  const now = wind.context.currentTime;
  const { gain } = wind.volume;
  const { frequency } = wind.low;
  gain.cancelScheduledValues(now);
  gain.setTargetAtTime(0.95, now, 0.35);
  gain.setTargetAtTime(LOUDNESS, now + 1.6, 1.4);
  frequency.cancelScheduledValues(now);
  frequency.setTargetAtTime(900, now, 0.4);
  frequency.setTargetAtTime(LOW, now + 1.4, 1.2);
  wind.air.Q.setTargetAtTime(0.7, now, 0.6);
}
