"use client";

import Link from "next/link";
import { useRef } from "react";
import { PencilLine } from "@/components/pencil-line";
import type { Lang } from "@/i18n";
import type { Dictionary } from "@/i18n/dictionary";
import { SceneCanvas } from "./scene-canvas";
import { useWordsAbove } from "./use-words-above";

type Part = "name" | keyof Dictionary["nobody"];

/**
 * The same place, but the bench is empty. One page answers for every address,
 * so it has all languages in it, and the styles show the right one.
 */
export function NobodyHere({
  texts,
}: {
  texts: ({ lang: Lang } & Record<Part, string>)[];
}) {
  const words = useRef<HTMLDivElement>(null);
  useWordsAbove(words);

  const say = (part: Part) =>
    texts.map((text) => (
      <span key={text.lang} lang={text.lang}>
        {text[part]}
      </span>
    ));

  return (
    <div className="page nobody">
      <header className="site-header">
        <span className="wordmark">{say("name")}</span>
      </header>
      <main className="page-main">
        <div className="closing">
          <div ref={words}>
            <h1 className="closing-words">{say("heading")}</h1>
            <p className="why">{say("why")}</p>
          </div>
        </div>
        <SceneCanvas empty />
        <div className="foot">
          <div className="ways-back">
            {texts.map(({ lang, back }) => (
              <Link key={lang} href={`/${lang}`} lang={lang} className="button next">
                {back}
                <PencilLine />
              </Link>
            ))}
          </div>
          <div className="note" />
          <div className="under" />
        </div>
      </main>
    </div>
  );
}
