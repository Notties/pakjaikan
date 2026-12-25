"use client";

import { useEffect, useRef } from "react";
import { getScene, startScene } from "../effects/scene/scene";
import { useUnsent } from "../model/unsent.store";

/**
 * Two friends, a cat and a tree. The page works the same if they cannot be
 * drawn. When it is `empty`, only the cat is there.
 */
export function SceneCanvas({ empty = false }: { empty?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const bench = useRef<HTMLDivElement>(null);
  const closing = useUnsent((state) => state.stage === "closing");

  useEffect(() => {
    const page = canvas.current?.closest<HTMLElement>(".page");
    if (!canvas.current || !bench.current || !page) return;
    return startScene(canvas.current, { bench: bench.current, page, empty }) ?? undefined;
  }, [empty]);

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
