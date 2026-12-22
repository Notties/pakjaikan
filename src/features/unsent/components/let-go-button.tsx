import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { PencilLine } from "@/components/pencil-line";
import type { Dictionary } from "@/i18n/dictionary";
import { clamp } from "../effects/math";
import { steady } from "../effects/scene/pencil";

/** Seconds to hold before the letter goes, and to settle back after lifting. */
const HOLD = 1.5;
const SETTLE = 0.45;
/** Milliseconds. A shorter press is a tap, which asks instead. */
const TAP = 320;
/** A second tap sooner than this is a double tap, not an answer. */
const DOUBLE_TAP = 450;

/** Up and down strokes from left to right, as someone would colour it in. */
function scribble(gap: number, slant: number) {
  let path = "";
  for (let x = -slant; x < 200 + slant; x += gap) {
    const at = x + (steady(x * 2.7) - 0.5) * 3;
    path += `${path ? "L" : "M"}${at.toFixed(1)} 58L${(at + slant).toFixed(1)} 2`;
  }
  return path;
}
const STROKES = [
  { path: scribble(6.5, 27), color: "var(--color-scribble)", width: 7 },
  { path: scribble(9, 27), color: "var(--color-scribble-deep)", width: 3 },
];

/** Android only: iPhones do not let a web page vibrate. */
function buzz(milliseconds: number) {
  try {
    navigator.vibrate?.(Math.round(milliseconds));
  } catch {
    // Some browsers refuse. The hold works without it.
  }
}

interface Props {
  text: Dictionary["letter"];
  disabled: boolean;
  asking: boolean;
  onAsk: () => void;
  /** Runs on every frame of a hold, with how far it has come from 0 to 1. */
  onHold: (amount: number) => void;
  onHoldingChange: (holding: boolean) => void;
  onRelease: () => void;
}

/** Hold it to let go. A tap or the keyboard works too, and asks once first. */
export function LetGoButton({
  text,
  disabled,
  asking,
  onAsk,
  onHold,
  onHoldingChange,
  onRelease,
}: Props) {
  const [holding, setHolding] = useState(false);
  const fill = useRef<SVGSVGElement>(null);
  const hold = useRef({
    down: false,
    amount: 0,
    frame: 0,
    last: 0,
    nextBuzz: 0,
    startedAt: 0,
    ignoreClick: false,
    askedAt: 0,
  });

  useEffect(() => {
    const { current } = hold;
    return () => cancelAnimationFrame(current.frame);
  }, []);

  const setHeld = (value: boolean) => {
    hold.current.down = value;
    setHolding(value);
    onHoldingChange(value);
  };

  const run = () => {
    const state = hold.current;
    const beat = (now: number) => {
      const dt = clamp((now - state.last) / 1000, 0, 0.05);
      state.last = now;
      state.amount = clamp(state.amount + (state.down ? dt / HOLD : -dt / SETTLE));
      fill.current?.style.setProperty("--rest", `${1 - state.amount}`);
      onHold(state.amount);

      if (state.down && now > state.nextBuzz) {
        state.nextBuzz = now + 160;
        buzz(2 + state.amount ** 2 * 9);
      }
      if (state.amount >= 1) {
        buzz(32);
        setHeld(false);
        onRelease();
      } else if (state.down || state.amount > 0) {
        state.frame = requestAnimationFrame(beat);
      }
    };
    cancelAnimationFrame(state.frame);
    state.last = performance.now();
    state.frame = requestAnimationFrame(beat);
  };

  const press = (event: PointerEvent<HTMLButtonElement>) => {
    const state = hold.current;
    state.ignoreClick = false;
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    state.startedAt = event.timeStamp;
    state.nextBuzz = 0;
    setHeld(true);
    run();
  };

  const lift = (event: PointerEvent) => {
    const state = hold.current;
    if (!state.down) return;
    state.ignoreClick = event.timeStamp - state.startedAt > TAP;
    setHeld(false);
  };

  const click = (event: MouseEvent) => {
    const state = hold.current;
    if (state.ignoreClick) {
      state.ignoreClick = false;
    } else if (!asking) {
      state.askedAt = event.timeStamp;
      onAsk();
    } else if (event.timeStamp - state.askedAt > DOUBLE_TAP) {
      buzz(32);
      onRelease();
    }
  };

  return (
    <button
      type="button"
      className="button let-go"
      data-held={holding || undefined}
      disabled={disabled}
      onPointerDown={press}
      onPointerUp={lift}
      onPointerCancel={lift}
      onContextMenu={(event) => event.preventDefault()}
      onClick={click}
    >
      <svg
        ref={fill}
        className="scribble"
        viewBox="0 0 200 60"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {STROKES.map(({ path, color, width }) => (
          <path
            key={color}
            d={path}
            pathLength={1}
            stroke={color}
            strokeWidth={width}
          />
        ))}
      </svg>
      <span>{holding ? text.holding : asking ? text.confirm : text.release}</span>
      <PencilLine />
    </button>
  );
}
