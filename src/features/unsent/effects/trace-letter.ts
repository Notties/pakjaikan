import type { LetterTrace, Rect } from "../model/unsent.store";

const toRect = ({ x, y, width, height }: DOMRect): Rect => ({
  x,
  y,
  width,
  height,
});

/** Measures the sheet and its lines of text. No characters are read. */
export function traceLetter(sheet: HTMLElement): LetterTrace {
  const lines: Rect[] = [];
  for (const block of sheet.querySelectorAll("[data-ink]")) {
    const range = document.createRange();
    range.selectNodeContents(block);
    for (const box of range.getClientRects()) {
      if (box.width > 2) lines.push(toRect(box));
    }
  }
  return { sheet: toRect(sheet.getBoundingClientRect()), lines };
}
