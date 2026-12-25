import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { PencilLine } from "@/components/pencil-line";
import type { Dictionary } from "@/i18n/dictionary";
import { clamp } from "../effects/math";
import { prefersReducedMotion } from "../effects/motion";
import { getScene } from "../effects/scene/scene";
import { useSky } from "../effects/sky";
import { createWaterColour, SPILL, type WaterColour } from "../effects/water-colour";

/** Seconds to hold before the letter goes, and to settle back after lifting. */
const HOLD = 5;
const SETTLE = 1.4;
/** Milliseconds. A shorter press is a tap, which asks instead. */
const TAP = 320;
/** After the first letter, before what a hold shows is got ready. */
const SETTLES = 400;
/** A second tap sooner than this is a double tap, not an answer. */
const DOUBLE_TAP = 450;

/** Android only: iPhones do not let a web page vibrate. */
function buzz(milliseconds: number) {
  try {
    navigator.vibrate?.(Math.round(milliseconds));
  } catch {
    // Some browsers refuse. The hold works without it.
  }
}

/** The button goes with the letter. What it showed fades where it was. */
function leaveBehind(button: HTMLElement) {
  const { left, top, width, height } = button.getBoundingClientRect();
  const shadow = document.createElement("div");
  shadow.className = `${button.className} left-behind`;
  shadow.setAttribute("aria-hidden", "true");
  shadow.toggleAttribute("data-washed", true);
  shadow.append(...Array.from(button.childNodes, (child) => child.cloneNode(true)));
  Object.assign(shadow.style, {
    left: `${left}px`,
    top: `${top}px`,
    width: `${width}px`,
    height: `${height}px`,
  });
  const drawn = button.querySelector("canvas");
  if (drawn?.width) shadow.querySelector("canvas")?.getContext("2d")?.drawImage(drawn, 0, 0);
  document.body.append(shadow);
  shadow.addEventListener("animationend", (event) => {
    if (event.target === shadow) shadow.remove();
  });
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
  const button = useRef<HTMLButtonElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const colour = useRef<WaterColour>(null);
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

  /** Made once there is something to let go, or at the latest by the press. */
  const getColour = () => {
    if (!button.current || !canvas.current) return null;
    colour.current ??= createWaterColour(
      canvas.current,
      { width: button.current.offsetWidth, height: button.current.offsetHeight },
      prefersReducedMotion(),
    );
    return colour.current;
  };
  useEffect(() => {
    if (disabled) return;
    const timer = setTimeout(() => {
      getColour();
      getScene()?.expectHold();
    }, SETTLES);
    return () => clearTimeout(timer);
  }, [disabled]);

  const letGo = () => {
    buzz(32);
    if (button.current && !prefersReducedMotion()) leaveBehind(button.current);
    onRelease();
  };

  const setHeld = (value: boolean) => {
    hold.current.down = value;
    setHolding(value);
    onHoldingChange(value);
  };

  const run = () => {
    const state = hold.current;
    const beat = (now: number) => {
      // Slow phones draw fewer frames, but the hold takes as long for everyone.
      const dt = clamp((now - state.last) / 1000, 0, 0.25);
      state.last = now;
      state.amount = clamp(state.amount + (state.down ? dt / HOLD : -dt / SETTLE));
      getColour()?.paint(state.amount, useSky.getState().night);
      onHold(state.amount);

      if (state.down && now > state.nextBuzz) {
        state.nextBuzz = now + 160;
        buzz(2 + state.amount ** 2 * 9);
      }
      if (state.amount >= 1) {
        setHeld(false);
        letGo();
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
    if (!state.amount) {
      const { left, width } = event.currentTarget.getBoundingClientRect();
      getColour()?.start((event.clientX - left) / width);
    }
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
      letGo();
    }
  };

  const says = holding ? text.holding : asking ? text.confirm : text.release;

  return (
    <button
      ref={button}
      type="button"
      className="button let-go"
      data-washed={holding || undefined}
      disabled={disabled}
      onPointerDown={press}
      onPointerUp={lift}
      onPointerCancel={lift}
      onContextMenu={(event) => event.preventDefault()}
      onClick={click}
    >
      <canvas ref={canvas} className="wash" style={{ inset: -SPILL }} aria-hidden="true" />
      <span className="says">
        {[text.release, text.holding, text.confirm].map((words) => (
          <span key={words} aria-hidden={words !== says}>
            {words}
          </span>
        ))}
      </span>
      <PencilLine />
    </button>
  );
}
