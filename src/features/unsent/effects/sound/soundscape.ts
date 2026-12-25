import { between, clamp } from "../math";
import { type Mark, neverTheSame } from "./lead";
import { createOpeningSounds } from "./opening-sounds";
import { hertz, type Instrument, type Parts } from "./parts";

/** Eight slow chords in F. By night they sink to D flat. */
const CHORDS: readonly (readonly number[])[] = [
  [41, 48, 57, 64],
  [38, 45, 53, 60],
  [45, 48, 53, 60],
  [43, 50, 58, 65],
  [41, 48, 57, 64],
  [38, 45, 53, 60],
  [43, 50, 58, 65],
  [41, 48, 55, 57],
];
const NIGHT_SHIFT = -4;
/** Seconds for one chord. */
const LASTS = { day: 6, night: 6.9 };
const LEVEL = 0.68;
/** The pencil is quiet: wind and birds stay in front of it. */
const LEAD = 0.34;
/** Beats of wings that are heard as the letter goes. */
const WINGS = 34;

const pick = <T,>(from: readonly T[]) => from[Math.floor(Math.random() * from.length)];

/**
 * Wind, birds by day and crickets by night, and soft chords far behind them.
 * It answers writing, holding the button and letting go, and is never told
 * what was written.
 */
export function createSoundscape(context: AudioContext, parts: Parts, startsAtNight: boolean) {
  let night = startsAtNight;
  const { noise } = parts;

  /* --- The way out ------------------------------------------------------- */

  const out = new GainNode(context, { gain: 0 });
  // Small speakers and tired ears both want little at the very bottom.
  out
    .connect(new BiquadFilterNode(context, { type: "highpass", frequency: 65, Q: 0.4 }))
    .connect(new BiquadFilterNode(context, { type: "lowshelf", frequency: 210, gain: -5 }))
    .connect(new GainNode(context, { gain: LEVEL }))
    .connect(context.destination);
  const room = new ConvolverNode(context, { buffer: parts.room });
  room.connect(new GainNode(context, { gain: 0.95 })).connect(out);

  /** Something heard directly, and also through the room. */
  const channel = (direct: number, echo: number) => {
    const input = new GainNode(context);
    input.connect(new GainNode(context, { gain: direct })).connect(out);
    input.connect(new GainNode(context, { gain: echo })).connect(room);
    return input;
  };
  const music = channel(1.25, 0.8);
  const touch = channel(0.7, 0.55);
  const far = channel(0.35, 0.8);
  const paper = channel(1, 0.1);

  /* --- Wind and crickets -------------------------------------------------- */

  const loop = (buffer: AudioBuffer, playbackRate = 1) => {
    const source = new AudioBufferSourceNode(context, { buffer, loop: true, playbackRate });
    source.start(0, between(0, buffer.duration - 0.1));
    return source;
  };
  const air = new GainNode(context, { gain: 1.9 });
  const breeze = new GainNode(context, { gain: 0.1 });
  const rustle = new GainNode(context, { gain: 0.03 });
  air.connect(out);
  loop(noise)
    .connect(new BiquadFilterNode(context, { type: "lowpass", frequency: 420, Q: 0.3 }))
    .connect(breeze)
    .connect(air);
  loop(noise, 0.83)
    .connect(new BiquadFilterNode(context, { type: "bandpass", frequency: 2300, Q: 0.45 }))
    .connect(new BiquadFilterNode(context, { type: "lowpass", frequency: 4200 }))
    .connect(rustle)
    .connect(air);

  const insects = new GainNode(context, { gain: night ? 1.9 : 0 });
  insects.connect(out);
  parts.crickets.forEach((buffer, i) =>
    loop(buffer)
      .connect(new GainNode(context, { gain: i ? 0.007 : 0.011 }))
      .connect(new StereoPannerNode(context, { pan: i ? 0.7 : -0.6 }))
      .connect(insects),
  );

  /* --- Notes -------------------------------------------------------------- */

  const play = (
    instrument: Instrument,
    into: AudioNode,
    pitch: number,
    at: number,
    loud: number,
    pan = clamp((pitch - 62) / 40, -0.45, 0.45),
  ) => {
    const near = instrument.reduce((a, b) =>
      Math.abs(b.pitch - pitch) < Math.abs(a.pitch - pitch) ? b : a,
    );
    const source = new AudioBufferSourceNode(context, {
      buffer: near.buffer,
      playbackRate: 2 ** ((pitch - near.pitch) / 12),
    });
    source
      // Played gently, a string is darker too.
      .connect(new BiquadFilterNode(context, { type: "lowpass", frequency: 900 + loud * 4200, Q: 0.2 }))
      .connect(new GainNode(context, { gain: loud }))
      .connect(new StereoPannerNode(context, { pan }))
      .connect(into);
    source.start(at);
  };

  /** A chord that swells and fades behind everything else. */
  const swellChord = (pitches: readonly number[], at: number, lasts: number) => {
    const shade = new BiquadFilterNode(context, {
      type: "lowpass",
      frequency: night ? 430 : 600,
      Q: 0.3,
    });
    const level = new GainNode(context, { gain: 0 });
    level.gain.setValueAtTime(0, at);
    level.gain.setTargetAtTime(0.046, at, lasts * 0.3);
    level.gain.setTargetAtTime(0, at + lasts * 0.95, lasts * 0.28);
    shade.frequency.setTargetAtTime(night ? 560 : 860, at, lasts * 0.5);
    shade.connect(level).connect(music);
    const steady = new StereoPannerNode(context, { pan: -0.25 });
    const beside = new GainNode(context, { gain: 0.4 });
    steady.connect(shade);
    beside.connect(new StereoPannerNode(context, { pan: 0.7 })).connect(shade);
    pitches.forEach((pitch, i) => {
      for (const [detune, into] of [[-1.5, steady], [4 + i, beside]] as const) {
        const tone = new OscillatorNode(context, {
          type: "triangle",
          frequency: hertz(pitch),
          detune,
        });
        tone.connect(into);
        tone.start(at);
        tone.stop(at + lasts * 2.4);
      }
    });
  };

  let chord = 0;
  let sounding = CHORDS[0];
  const planChord = (at: number) => {
    const lasts = night ? LASTS.night : LASTS.day;
    const move = night ? NIGHT_SHIFT : 0;
    const [bass, ...rest] = CHORDS[chord].map((pitch) => pitch + move);
    sounding = [bass, ...rest];
    swellChord([bass + 12, ...rest], at, lasts);
    // Now and then a single note, never on the beat.
    for (const half of [0, 1])
      if ((half && chord % 2 === 0) || Math.random() < 0.22)
        play(
          parts.piano, music, pick(rest) + 12,
          at + lasts * (half * 0.5 + between(0, 0.33)), 0.24 * between(0.86, 1.1),
        );
    chord = (chord + 1) % CHORDS.length;
    return lasts;
  };

  /* --- Birds -------------------------------------------------------------- */

  const chirp = (at: number, from: number, to: number, lasts: number, loud: number, pan: number) => {
    const tone = new OscillatorNode(context, { frequency: from });
    const level = new GainNode(context, { gain: 0 });
    tone.frequency.setValueAtTime(from, at);
    tone.frequency.exponentialRampToValueAtTime(to, at + lasts);
    level.gain.setValueAtTime(0, at);
    level.gain.linearRampToValueAtTime(loud, at + lasts * 0.35);
    level.gain.linearRampToValueAtTime(0, at + lasts);
    tone.connect(level).connect(new StereoPannerNode(context, { pan })).connect(far);
    tone.start(at);
    tone.stop(at + lasts + 0.02);
  };

  /** Three birds, each with a small song of its own. */
  const sing = (at: number) => {
    const pan = between(-0.85, 0.85);
    const loud = between(0.018, 0.039);
    const pitch = between(2300, 3000);
    const bird = Math.random();
    if (bird < 0.45) {
      const notes = pick([2, 3, 4]);
      for (let i = 0, time = at; i < notes; i++, time += between(0.2, 0.34))
        chirp(time, pitch * between(1.05, 1.25), pitch * between(0.84, 0.98), between(0.11, 0.2), loud, pan);
    } else if (bird < 0.75) {
      const notes = pick([5, 6, 8]);
      for (let i = 0; i < notes; i++)
        chirp(at + i * 0.088, pitch * 1.18, pitch * 1.32, 0.055, loud * 0.6 * (1 - i * 0.07), pan);
    } else {
      chirp(at, pitch * 0.72, pitch * 0.76, 0.34, loud, pan);
      chirp(at + 0.42, pitch * 0.6, pitch * 0.58, 0.5, loud, pan);
    }
  };

  /* --- Wings and the pencil ----------------------------------------------- */

  const flap = (at: number, loud: number, tone: number, pan: number) => {
    const wing = new AudioBufferSourceNode(context, { buffer: noise });
    const level = new GainNode(context, { gain: 0 });
    level.gain.setValueAtTime(0, at);
    level.gain.linearRampToValueAtTime(loud, at + 0.035);
    level.gain.linearRampToValueAtTime(0, at + 0.1);
    wing
      .connect(new BiquadFilterNode(context, { type: "bandpass", frequency: tone, Q: 0.8 }))
      .connect(level)
      .connect(new StereoPannerNode(context, { pan }))
      .connect(touch);
    wing.start(at, between(0, 9), 0.12);
  };

  let hand = 0;
  const next = neverTheSame();
  const stroke = (mark: Mark, press: number, loud: number, at = 0) => {
    const all = parts.lead[mark];
    // The hand moves along the line instead of jumping about.
    hand = mark === "line" ? -0.3 : clamp(hand + between(-0.08, 0.11), -0.35, 0.35);
    const source = new AudioBufferSourceNode(context, {
      buffer: all[next(mark, all.length)],
      playbackRate: between(0.9, 1.12),
    });
    source
      .connect(new BiquadFilterNode(context, { type: "lowpass", frequency: between(1950, 2650), Q: 0 }))
      // A lighter hand is a duller one too.
      .connect(new BiquadFilterNode(context, { type: "highshelf", frequency: 2600, gain: (press - 1) * 12 }))
      .connect(new GainNode(context, { gain: LEAD * press * loud }))
      .connect(new StereoPannerNode(context, { pan: hand }))
      .connect(paper);
    source.start(at);
  };

  /* --- What happens by itself, and what answers a hand -------------------- */

  let nextChord = 0;
  let nextGust = 0;
  let nextSong = context.currentTime + 2.5;
  let held = 0;
  let climbed = 0;
  const openingSounds = createOpeningSounds(context, {
    parts, near: paper, touch, far, play, flap, sing: (at) => !night && sing(at),
    chord: () => sounding,
    stroke: (at, loud) => stroke("letter", between(0.7, 1), loud, at),
  });

  return {
    /** What is heard with the opening. */
    open: openingSounds,
    /** Everything comes and goes with this. */
    volume: out.gain,
    /** Plans what happens before `until`. Call it now and then. */
    plan(until: number) {
      const now = context.currentTime;
      nextGust = Math.max(nextGust, now);
      nextSong = Math.max(nextSong, now);
      if (nextChord < now) nextChord = now + 0.15;
      while (nextGust < until) {
        const strength = Math.random() ** 1.6;
        const lasts = between(3.5, 7);
        const leaves = 0.012 + strength * 0.05 + held * 0.04;
        breeze.gain.setTargetAtTime(0.07 + strength * 0.13 + held * 0.1, nextGust, lasts * 0.35);
        rustle.gain.setTargetAtTime(leaves * (night ? 0.45 : 1), nextGust, lasts * 0.35);
        nextGust += lasts;
      }
      while (nextSong < until) {
        if (!night) sing(nextSong);
        nextSong += between(3.2, 9);
      }
      while (nextChord < until) nextChord += planChord(nextChord);
    },
    setNight(value: boolean) {
      night = value;
      insects.gain.setTargetAtTime(night ? 1.9 : 0, context.currentTime, 1.4);
    },
    /** Soft lead on paper, a hand that moves on, or a rubber. */
    write(mark: Mark) {
      stroke(mark, between(0.7, 1.1), mark === "letter" ? 1 : 0.5);
    },
    /** Small notes climb as the flowers open. */
    hold(amount: number) {
      const step = Math.floor(amount * 11);
      const pitches = sounding.slice(1);
      held = amount;
      climbed = Math.min(climbed, step);
      for (; climbed < step; climbed++) {
        const higher = 12 * (1 + Math.floor(climbed / pitches.length));
        play(
          parts.musicBox, touch, pitches[climbed % pitches.length] + higher,
          context.currentTime, 0.12 + 0.13 * amount, Math.sin(climbed * 2.1) * 0.6,
        );
      }
    },
    /** The chord opens, and wings pass from one side to the other. */
    release() {
      const now = context.currentTime;
      held = climbed = 0;
      sounding.forEach((pitch, i) => {
        play(parts.piano, touch, pitch + (i ? 12 : 0), now + i * 0.09, 0.34);
        if (i) play(parts.musicBox, touch, pitch + 24, now + 0.35 + i * 0.13, 0.16);
      });
      for (let i = 0; i < WINGS; i++) {
        const along = i / WINGS;
        flap(
          now + 0.5 + along * 3.6 + between(0, 0.07),
          0.09 * Math.sin(Math.PI * Math.min(1, along * 1.1 + 0.08)),
          700 + along * 700,
          clamp(-0.5 + along * 1.2 + between(-0.2, 0.2), -1, 1),
        );
      }
    },
  };
}
