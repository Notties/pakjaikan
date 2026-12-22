import { create } from "zustand";
import { between } from "./math";

/**
 * The scratch of a pencil, made from noise in the browser. Nothing is
 * downloaded, and it is silent until someone turns it on. It is told that a
 * letter was written, never which one.
 */

/** Seconds. Letters that arrive together share one scratch. */
const APART = 0.06;

let paper: { context: AudioContext; noise: AudioBuffer } | null = null;
let last = 0;

export const usePencilSound = create<{ on: boolean }>()(() => ({ on: false }));

function build() {
  const context = new AudioContext();
  const { sampleRate } = context;
  const noise = context.createBuffer(1, sampleRate * 2, sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) void context.suspend();
    else if (usePencilSound.getState().on) void context.resume();
  });
  return { context, noise };
}

/** Two or three short strokes of lead: a bright hiss over a little body. */
function stroke({ context, noise }: NonNullable<typeof paper>, start: number) {
  const source = context.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  source.playbackRate.value = between(0.75, 1.1);

  const volume = new GainNode(context, { gain: 0 });
  source
    .connect(new BiquadFilterNode(context, { type: "bandpass", frequency: between(2700, 4000), Q: 0.8 }))
    .connect(new BiquadFilterNode(context, { type: "lowpass", frequency: 6200 }))
    .connect(volume);
  source
    .connect(new BiquadFilterNode(context, { type: "bandpass", frequency: between(520, 700), Q: 1.1 }))
    .connect(new GainNode(context, { gain: 0.5 }))
    .connect(volume);
  volume.connect(context.destination);

  const { gain } = volume;
  const strokes = Math.random() < 0.4 ? 3 : 2;
  let time = start;
  for (let i = 0; i < strokes; i++) {
    const length = between(0.05, 0.11);
    const loud = between(0.09, 0.15);
    gain.setValueAtTime(0, time);
    gain.linearRampToValueAtTime(loud, time + length * 0.35);
    gain.linearRampToValueAtTime(loud * 0.55, time + length * 0.7);
    gain.linearRampToValueAtTime(0, time + length);
    time += length + between(0.012, 0.032);
  }
  source.start(start, between(0, 1.5));
  source.stop(time);
}

/** Call from a press: browsers refuse sound that nobody asked for. */
export function togglePencilSound() {
  const on = !usePencilSound.getState().on;
  try {
    paper ??= build();
    if (on) {
      void paper.context.resume();
      const now = paper.context.currentTime;
      stroke(paper, now + 0.03);
      stroke(paper, now + 0.3);
    } else {
      void paper.context.suspend();
    }
    usePencilSound.setState({ on });
  } catch {
    usePencilSound.setState({ on: false });
  }
}

/** One letter was written. */
export function scratch() {
  if (!paper || !usePencilSound.getState().on) return;
  const now = paper.context.currentTime;
  if (now - last < APART) return;
  last = now;
  stroke(paper, now);
}
