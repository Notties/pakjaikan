"use client";

import { useEffect, useRef } from "react";
import { getScene, startScene } from "../effects/scene/scene";
import { useUnsent } from "../model/unsent.store";

/** Two friends and a cat. The page works the same if they cannot be drawn. */
export function SceneCanvas() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const bench = useRef<HTMLDivElement>(null);
  const closing = useUnsent((state) => state.stage === "closing");

  useEffect(() => {
    if (!canvas.current || !bench.current) return;
    return startScene(canvas.current, bench.current) ?? undefined;
  }, []);

  useEffect(() => {
    getScene()?.setTogether(closing);
  }, [closing]);

  return (
    <>
      <canvas
        ref={canvas}
        className="scene"
        aria-hidden="true"
        data-testid="scene"
      />
      {/* Keeps their place in the page. */}
      <div ref={bench} className="bench" />
    </>
  );
}
