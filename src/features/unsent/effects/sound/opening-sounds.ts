import { between, clamp } from "../math";
import type { Cue } from "../scene/opening";
import type { Instrument, Parts } from "./parts";

interface Tools {
  parts: Parts;
  /** Close by, in the room, and far away. */
  near: AudioNode;
  touch: AudioNode;
  far: AudioNode;
  play: (instrument: Instrument, into: AudioNode, pitch: number, at: number, loud: number, pan?: number) => void;
  /** The notes of the chord that is heard now, the lowest first. */
  chord: () => readonly number[];
  /** One beat of a wing. */
  flap: (at: number, loud: number, tone: number, pan: number) => void;
  sing: (at: number) => void;
  /** One stroke of the pencil. */
  stroke: (at: number, loud: number) => void;
}

/**
 * What is heard in the opening, each sound with what is seen: the cat, what
 * lands on its nose, the sneeze, the view that steps back, everything that
 * grows, and the birds that become the name.
 */
export function createOpeningSounds(context: AudioContext, tools: Tools) {
  const { parts, near, touch, far, play, chord, flap, sing, stroke } = tools;

  /** Air that moves: noise around one tone, which may slide. */
  const air = (
    into: AudioNode,
    { at, lasts, loud, from, to = from, rises = 0.4, Q = 0.7 }: {
      at: number; lasts: number; loud: number; from: number; to?: number; rises?: number; Q?: number;
    },
  ) => {
    const source = new AudioBufferSourceNode(context, { buffer: parts.noise });
    const tone = new BiquadFilterNode(context, { type: "bandpass", frequency: from, Q });
    const level = new GainNode(context, { gain: 0 });
    tone.frequency.setValueAtTime(from, at);
    tone.frequency.exponentialRampToValueAtTime(to, at + lasts);
    level.gain.setValueAtTime(0, at);
    level.gain.linearRampToValueAtTime(loud, at + lasts * rises);
    level.gain.setTargetAtTime(0, at + lasts * rises, (lasts * (1 - rises)) / 3.5);
    source.connect(tone).connect(level).connect(into);
    source.start(at, between(0, 6), lasts * 1.3);
    return level;
  };

  /** So close to a cat, it can be heard: in, and out again. */
  const purr = (at: number, breaths: number) => {
    const rumble = new GainNode(context, { gain: 0.5 });
    const beat = new OscillatorNode(context, { type: "triangle", frequency: 24 });
    beat.connect(new GainNode(context, { gain: 0.5 })).connect(rumble.gain);
    beat.start(at);
    beat.stop(at + breaths * 1.3);
    rumble.connect(near);
    for (let i = 0; i < breaths; i++)
      air(rumble, {
        at: at + i * 0.92, lasts: 1, loud: i % 2 ? 0.46 : 0.36, from: i % 2 ? 300 : 360, rises: 0.45, Q: 0.5,
      });
  };

  /** A note of the chord, `i` steps up. */
  const step = (i: number, higher = 12) => {
    const [, ...notes] = chord();
    return notes[i % notes.length] + higher + 12 * Math.floor(i / notes.length);
  };
  const bell = (i: number, at: number, loud: number, pan?: number, higher = 24) =>
    play(parts.musicBox, touch, step(i, higher), at, loud, pan);

  const cues: Record<Cue, (now: number) => void> = {
    starts: (now) => purr(now + 0.15, 3),
    /** A butterfly comes down in small turns. */
    flutters(now) {
      for (let i = 0; i < 13; i++)
        flap(now + i * 0.098 + between(0, 0.02), 0.05 - i * 0.002, 1900, 0.7 - i * 0.05);
      [4, 3, 2].forEach((note, i) => bell(note, now + 0.1 + i * 0.4, 0.1, 0.5 - i * 0.2));
    },
    /** A small light comes closer. */
    glows: (now) => [2, 4, 3, 1].forEach((note, i) => bell(note, now + i * 0.36, 0.1, -0.6 + i * 0.2)),
    lands: (now) => bell(0, now, 0.2, 0),
    flicks: (now) => void air(near, { at: now, lasts: 0.07, loud: 0.16, from: 1500 }),
    /** Something tickles: in, further in, and as far as it goes. */
    tickles(now) {
      [0, 0.24, 0.48].forEach((later, i) =>
        air(near, {
          at: now + later, lasts: 0.2 + i * 0.04, loud: 0.13 + i * 0.07,
          from: 1100 + i * 350, to: 1700 + i * 500, rises: 0.8, Q: 1.4,
        }),
      );
    },
    /** A very small sneeze. */
    sneezes(now) {
      air(near, { at: now, lasts: 0.26, loud: 0.85, from: 4600, to: 2400, rises: 0.06, Q: 0.6 });
      const voice = new OscillatorNode(context, { type: "triangle" });
      const level = new GainNode(context, { gain: 0 });
      voice.frequency.setValueAtTime(1250, now);
      voice.frequency.exponentialRampToValueAtTime(620, now + 0.13);
      level.gain.setValueAtTime(0, now);
      level.gain.linearRampToValueAtTime(0.13, now + 0.015);
      level.gain.linearRampToValueAtTime(0, now + 0.14);
      voice.connect(level).connect(near);
      voice.start(now);
      voice.stop(now + 0.16);
      for (let i = 0; i < 9; i++) flap(now + 0.2 + i * 0.085, 0.055 - i * 0.004, 2000, 0.1 + i * 0.07);
    },
    /** The view steps back, and there is more air. */
    widens(now) {
      air(touch, { at: now, lasts: 2.7, loud: 0.1, from: 320, to: 1050, rises: 0.55, Q: 0.5 });
    },
    /** The small light goes up to the lamp. */
    drifts: (now) => [0, 1, 2, 4, 5].forEach((note, i) => bell(note, now + i * 0.4, 0.11, 0.2 - i * 0.18)),
    lights(now) {
      for (const [later, loud] of [[0, 0.2], [0.2, 0.3]])
        air(near, { at: now + later, lasts: 0.03, loud, from: 2600, rises: 0.1, Q: 1.2 });
      const [bass, ...rest] = chord();
      play(parts.piano, touch, bass + 12, now + 0.22, 0.3, -0.4);
      play(parts.piano, touch, rest[1], now + 0.3, 0.22, -0.3);
    },
    /** Leaves and flowers come up one after another. */
    grows(now) {
      air(far, { at: now, lasts: 1.9, loud: 0.12, from: 2300, to: 3400, rises: 0.4, Q: 0.5 });
      for (let i = 0; i < 9; i++)
        bell(i, now + i * 0.17 + between(0, 0.05), 0.1 + 0.05 * Math.sin((i / 8) * Math.PI), Math.sin(i * 2.3) * 0.7, 12);
    },
    /** Many wings from both sides, closer and closer. */
    gathers(now) {
      for (let i = 0; i < 40; i++) {
        const along = i / 40;
        const side = i % 2 ? 1 : -1;
        flap(
          now + along * 3.1 + between(0, 0.08),
          0.062 * Math.sin(Math.PI * Math.min(1, along * 0.9 + 0.1)),
          900 + along * 500,
          clamp(side * (0.95 - along * 0.8) + between(-0.15, 0.15), -1, 1),
        );
      }
    },
    /** The name is written from left to right, a note for each bird that lands. */
    spells(now) {
      for (let i = 0; i < 8; i++) {
        const at = now + i * 0.17 + between(0, 0.03);
        const pan = -0.55 + (i / 7) * 1.1;
        play(parts.piano, touch, step(i, 12), at, 0.17, pan);
        if (i % 2) bell(i, at + 0.04, 0.07, pan);
      }
    },
    settles(now) {
      const [bass, ...rest] = chord();
      play(parts.piano, touch, bass + 12, now, 0.3, -0.2);
      rest.forEach((pitch, i) => play(parts.piano, touch, pitch + 12, now + 0.12 + i * 0.13, 0.24));
      bell(2, now + 0.6, 0.12, 0.2);
      sing(now + 1.5);
    },
    /** The question is written with the pencil. */
    asks(now) {
      for (let i = 0; i < 9; i++)
        stroke(now + i * 0.145 + between(0, 0.03), Math.sin(((i + 1.5) / 11) * Math.PI) * 0.9);
    },
  };

  return (cue: Cue) => cues[cue](context.currentTime + 0.01);
}
