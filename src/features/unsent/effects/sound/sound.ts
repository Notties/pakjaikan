import { create } from "zustand";
import { useSky } from "../sky";
import type { Cue } from "../scene/opening";
import type { Mark } from "./lead";
import { prepareSound } from "./parts";
import { RATE } from "./rate";
import { createSoundscape } from "./soundscape";

/** Seconds planned ahead, enough for a page that is busy for a moment. */
const AHEAD = 1.6;
const PLANS_EVERY = 300;
/** Milliseconds a browser gets to start playing before the opening goes on alone. */
const WAKES = 3000;
/** Milliseconds a browser gets to say that it plays without a touch. */
const ANSWERS = 250;
/** How slowly it comes, sooner with the opening, and how soon it goes, in seconds. */
const COMES = 1.1;
const COMES_SOON = 0.3;
const GOES = 0.25;
/** Seconds. Letters that arrive together share one scratch. */
const APART = 0.09;

/** Whether it can be heard. In memory only, like everything else. */
export const useSound = create<{ on: boolean }>()(() => ({ on: false }));

type Soundscape = ReturnType<typeof createSoundscape>;

let context: AudioContext | null = null;
let scape: Soundscape | null = null;
let sleeps: ReturnType<typeof setTimeout> | undefined;
let lastLetter = 0;
/** Sound is meant to be on, but browsers keep it back until the first touch. */
let waits = true;
/** The page would like to be heard, if the browser lets it. */
let wanted = false;
let made: Promise<boolean> | null = null;

const isOn = () => useSound.getState().on;

/** Waits for something, but not for long, and not for how it went. */
const atMost = (milliseconds: number, something: Promise<unknown>) =>
  Promise.race([
    something.catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, milliseconds)),
  ]);

function plan() {
  if (scape && context?.state === "running") scape.plan(context.currentTime + AHEAD);
}

function begin() {
  const own = new AudioContext({ sampleRate: RATE });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) void own.suspend();
    else if (isOn()) void own.resume();
  });
  // Only does something where a page may play by itself.
  if (!document.hidden) void own.resume().catch(() => {});
  made = prepareSound()
    .then((parts) => {
      scape = createSoundscape(own, parts, useSky.getState().night);
      useSky.subscribe(({ night }, before) => {
        if (night !== before.night) scape?.setNight(night);
      });
      setInterval(plan, PLANS_EVERY);
      if (wanted) playByItself();
      if (isOn()) fade();
      return true;
    })
    .catch(() => {
      useSound.setState({ on: false });
      return false;
    });
  return own;
}

/** Lets it come or go softly. It sleeps once it cannot be heard. */
function fade(comes = COMES) {
  if (!context) return;
  clearTimeout(sleeps);
  const own = context;
  scape?.volume.setTargetAtTime(isOn() ? 1 : 0, own.currentTime, isOn() ? comes : GOES);
  if (isOn()) void own.resume().then(plan);
  else sleeps = setTimeout(() => void own.suspend(), GOES * 6000);
}

/** Makes everything ahead. Says whether there is something to play. */
export async function readySound() {
  try {
    context ??= begin();
    return (await made) ?? false;
  } catch {
    return false;
  }
}

/** Browsers keep most pages silent until someone has touched them. */
export async function isSilenced() {
  // One that lets the page play needs a moment to start.
  if (context?.state === "suspended") await atMost(ANSWERS, context.resume());
  return context !== null && context.state !== "running";
}

/**
 * Some browsers let a page play by itself when they know it well. Never from a
 * tab nobody is looking at.
 */
export function playByItself(soon = false) {
  wanted = true;
  if (waits && context?.state === "running" && !document.hidden) turnSound(true, soon);
}

/** Call from a press: browsers refuse sound that nobody has touched the page for. */
export function turnSound(on: boolean, soon = false) {
  waits = false;
  try {
    if (on) context ??= begin();
    useSound.setState({ on });
    fade(soon ? COMES_SOON : COMES);
  } catch {
    useSound.setState({ on: false });
  }
}

const TOUCHES = ["pointerdown", "pointerup", "keydown"] as const;

/** Starts the sound with the first touch or key. */
export function soundWithFirstTouch() {
  const forget = () => {
    for (const touch of TOUCHES) document.removeEventListener(touch, start, true);
  };
  const start = () => {
    if (!waits) return forget();
    // A finger counts only once it is lifted.
    if (navigator.userActivation && !navigator.userActivation.isActive) return;
    forget();
    turnSound(true);
  };
  if (waits) for (const touch of TOUCHES) document.addEventListener(touch, start, true);
  return forget;
}

/** A touch wakes the sound. Waits until it plays, but not for long. */
export const wakeSound = () => {
  turnSound(true, true);
  return atMost(WAKES, Promise.all([made, context?.resume()]));
};

/** What the page does, answered only while the sound is on. */
export const sound = {
  /** Something in the opening that can be heard. */
  open(cue: Cue) {
    if (isOn() && context?.state === "running") scape?.open(cue);
  },
  /** Something was written or rubbed out. It is not told what. */
  write(mark: Mark) {
    if (!isOn() || !scape || !context) return;
    if (context.currentTime - lastLetter < APART) return;
    lastLetter = context.currentTime;
    scape.write(mark);
  },
  hold(amount: number) {
    if (isOn()) scape?.hold(amount);
  },
  release() {
    if (isOn()) scape?.release();
  },
};
