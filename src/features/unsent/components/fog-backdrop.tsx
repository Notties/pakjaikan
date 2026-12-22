"use client";

import { useEffect, useRef } from "react";
import { openFog } from "../effects/fog/fog";
import { useUnsent } from "../model/unsent.store";

/** The fog behind every page. Without WebGL, a still gradient stands in. */
export function FogBackdrop() {
  const host = useRef<HTMLDivElement>(null);
  const closing = useUnsent((state) => state.stage === "closing");

  useEffect(() => {
    const fog = host.current && openFog();
    if (!fog || !host.current) return;
    const stop = fog.start(host.current);

    let hand: { x: number; y: number; at: number } | null = null;
    const down = (event: PointerEvent) => {
      hand = { x: event.clientX, y: event.clientY, at: event.timeStamp };
      const pressed = event.target as Element | null;
      if (!pressed?.closest("button, a")) fog.touch(hand.x, hand.y);
    };
    const move = (event: PointerEvent) => {
      const next = { x: event.clientX, y: event.clientY, at: event.timeStamp };
      if (hand)
        fog.stir(
          next.x, next.y,
          next.x - hand.x, next.y - hand.y,
          (next.at - hand.at) / 1000,
        );
      hand = next;
    };
    const leave = () => {
      hand = null;
    };
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointercancel", leave);
    document.documentElement.addEventListener("pointerleave", leave);

    return () => {
      stop();
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointercancel", leave);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, []);

  useEffect(() => {
    openFog()?.setDawn(closing);
  }, [closing]);

  return <div ref={host} className="fog" aria-hidden="true" data-testid="fog" />;
}
