import { create } from "zustand";
import { useSky } from "../sky";
import { prepareSound, RATE } from "./parts";
import { createSoundscape } from "./soundscape";

/** Seconds planned ahead, enough for a page that is busy for a moment. */
const AHEAD = 1.6;
const PLANS_EVERY = 300;
/** How slowly it comes, and how soon it goes, in seconds. */
const COMES = 1.1;
const GOES = 0.25;
/** Seconds. Letters that arrive together share one scratch. */
const APART = 0.07;

/** Whether it can be heard. In memory only, like everything else. */
export const useSound = create<{ on: boolean }>()(() => ({ on: false }));

type Soundscape = ReturnType<typeof createSoundscape>;

let context: AudioContext | null = null;
let scape: Soundscape | null = null;
let sleeps: ReturnType<typeof setTimeout> | undefined;
let lastLetter = 0;
/** Sound is meant to be on, but browsers keep it back until the first touch. */
let waits = true;

const isOn = () => useSound.getState().on;

function plan() {
  if (scape && context?.state === "running") scape.plan(context.currentTime + AHEAD);
}

function begin() {
  const own = new AudioContext({ sampleRate: RATE });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) void own.suspend();
    else if (isOn()) void own.resume();
  });
  prepareSound()
    .then((parts) => {
      scape = createSoundscape(own, parts, useSky.getState().night);
      useSky.subscribe(({ night }, before) => {
        if (night !== before.night) scape?.setNight(night);
      });
      setInterval(plan, PLANS_EVERY);
      // Some browsers let a page they know well play by itself. Never from a
      // tab nobody is looking at.
      if (waits && own.state === "running" && !document.hidden) turnSound(true);
      else fade();
    })
    .catch(() => useSound.setState({ on: false }));
  return own;
}

/** Lets it come or go softly. It sleeps once it cannot be heard. */
function fade() {
  if (!context) return;
  clearTimeout(sleeps);
  const own = context;
  scape?.volume.setTargetAtTime(isOn() ? 1 : 0, own.currentTime, isOn() ? COMES : GOES);
  if (isOn()) void own.resume().then(plan);
  else sleeps = setTimeout(() => void own.suspend(), GOES * 6000);
}

/** Builds everything ahead of the first touch, which then only has to wake it. */
export function readySound() {
  context ??= begin();
}

/** Call from a press: browsers refuse sound that nobody has touched the page for. */
export function turnSound(on: boolean) {
  waits = false;
  try {
    if (on) context ??= begin();
    useSound.setState({ on });
    fade();
  } catch {
    useSound.setState({ on: false });
  }
}

const TOUCHES = ["pointerdown", "pointerup", "keydown"] as const;

/** Starts the sound with the first touch or key. The speaker speaks for itself. */
export function soundWithFirstTouch() {
  const forget = () => {
    for (const touch of TOUCHES) document.removeEventListener(touch, start, true);
  };
  const start = ({ target }: Event) => {
    if (!waits) return forget();
    if (target instanceof Element && target.closest(".sound")) return;
    // A finger counts only once it is lifted.
    if (navigator.userActivation && !navigator.userActivation.isActive) return;
    forget();
    turnSound(true);
  };
  if (waits) for (const touch of TOUCHES) document.addEventListener(touch, start, true);
  return forget;
}

/** What the page does, answered only while the sound is on. */
export const sound = {
  /** One letter was written. It is not told which. */
  write() {
    if (!isOn() || !scape || !context) return;
    if (context.currentTime - lastLetter < APART) return;
    lastLetter = context.currentTime;
    scape.write();
  },
  hold(amount: number) {
    if (isOn()) scape?.hold(amount);
  },
  release() {
    if (isOn()) scape?.release();
  },
};
