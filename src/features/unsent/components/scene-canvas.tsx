"use client";

import { useEffect, useRef } from "react";
import { getScene, startScene } from "../effects/scene/scene";
import { useUnsent } from "../model/unsent.store";

/** Two friends, a cat and a tree. The page works the same if they cannot be drawn. */
export function SceneCanvas() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const bench = useRef<HTMLDivElement>(null);
  const sky = useRef<HTMLDivElement>(null);
  const closing = useUnsent((state) => state.stage === "closing");

  useEffect(() => {
    const page = canvas.current?.closest<HTMLElement>(".page");
    if (!canvas.current || !bench.current || !sky.current || !page) return;
    const places = { bench: bench.current, sky: sky.current, page };
    return startScene(canvas.current, places) ?? undefined;
  }, []);

  useEffect(() => {
    getScene()?.setTogether(closing);
  }, [closing]);

  return (
    <>
      {/* The scene puts the light of the sun in here. */}
      <div ref={sky} className="sky" aria-hidden="true" />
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
