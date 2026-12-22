import type { LetterTrace, Rect } from "../model/unsent.store";

const toRect = ({ x, y, width, height }: DOMRect): Rect => ({
  x,
  y,
  width,
  height,
});

/**
 * Measures the sheet and the lines of text showing on it. A text field cannot
 * report its own lines, so a copy is laid out on top of it, measured, and
 * removed before the browser paints. Only rectangles leave this function.
 */
export function traceLetter(field: HTMLTextAreaElement): LetterTrace {
  const sheet = toRect(field.getBoundingClientRect());

  const copy = document.createElement("div");
  copy.className = field.className;
  copy.setAttribute("aria-hidden", "true");
  copy.style.cssText = `position:absolute;left:0;top:${-field.scrollTop}px;width:${field.clientWidth}px;visibility:hidden`;
  copy.textContent = field.value;
  field.after(copy);

  const range = document.createRange();
  range.selectNodeContents(copy);
  const lines = [...range.getClientRects()].filter((box) => {
    const middle = box.y + box.height / 2;
    return box.width > 2 && middle > sheet.y && middle < sheet.y + sheet.height;
  });
  copy.remove();

  return { sheet, lines: lines.map(toRect) };
}
