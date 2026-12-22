import type { LetterPicture } from "../model/unsent.store";

const MAX_PIXEL_RATIO = 2;
/** How far a long letter fades at the edge of its field, in pixels. */
const FADE = 64;

interface Row {
  text: string;
  left: number;
  top: number;
  height: number;
}

/**
 * A text field cannot say where its own words are, so a hidden copy is laid
 * out in the same place, measured, and removed before the browser paints.
 */
function measure<T>(field: HTMLTextAreaElement, read: (text: Text) => T) {
  const copy = document.createElement("div");
  copy.className = field.className;
  copy.setAttribute("aria-hidden", "true");
  copy.style.cssText = `position:absolute;inset:${-field.scrollTop}px auto auto 0;width:${field.clientWidth}px;height:auto;padding-top:${getComputedStyle(field).paddingTop};mask:none;visibility:hidden`;
  const text = document.createTextNode(field.value);
  copy.append(text);
  field.after(copy);
  try {
    return read(text);
  } finally {
    copy.remove();
  }
}

/** How tall the writing is, without the space above it. */
export const writingHeight = (field: HTMLTextAreaElement) =>
  measure(field, (text) => {
    // An empty letter still has the line the caret waits on.
    if (!text.data || text.data.endsWith("\n")) text.appendData("x");
    const range = document.createRange();
    range.selectNodeContents(text);
    return range.getBoundingClientRect().height;
  });

/** Where some characters are on screen, if they can be seen. */
export function whereIs(field: HTMLTextAreaElement, from: number, to: number) {
  const view = field.getBoundingClientRect();
  return measure(field, (text) => {
    const range = document.createRange();
    range.setStart(text, from);
    range.setEnd(text, to);
    return [...range.getClientRects()].filter(
      (box) => box.width > 1 && box.top > view.top - 4 && box.bottom < view.bottom + 4,
    );
  });
}

/** How much of a long letter's top and bottom should melt into the fog. */
export function fadingEdges(field: HTMLTextAreaElement) {
  const above = field.scrollTop;
  const below = field.scrollHeight - field.clientHeight - above;
  return {
    top: Math.min(FADE, above),
    bottom: Math.min(FADE, Math.max(0, below - 2)),
  };
}

/** The first character that has not scrolled away, found by halving. */
function firstVisible(text: Text, range: Range, top: number) {
  let low = 0;
  let high = text.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    range.setStart(text, middle);
    range.setEnd(text, middle + 1);
    if (range.getBoundingClientRect().bottom < top) low = middle + 1;
    else high = middle;
  }
  return low;
}

function visibleRows(field: HTMLTextAreaElement) {
  const view = field.getBoundingClientRect();
  return measure(field, (text) => {
    const rows: Row[] = [];
    const range = document.createRange();
    const letters = new Intl.Segmenter(undefined, { granularity: "grapheme" });
    // Starts at a line break, so no letter is cut in half.
    const first = firstVisible(text, range, view.top + 2);
    const start = text.data.lastIndexOf("\n", first) + 1;
    for (const { segment, index: at } of letters.segment(text.data.slice(start))) {
      const index = start + at;
      range.setStart(text, index);
      range.setEnd(text, index + segment.length);
      const box = range.getBoundingClientRect();
      if (box.top > view.bottom - 2) break;
      if (!box.width || box.bottom < view.top + 2) continue;
      const row = rows.at(-1);
      if (row && Math.abs(row.top - box.top) < box.height / 2) {
        row.text += segment;
        row.left = Math.min(row.left, box.left);
      } else {
        rows.push({
          text: segment,
          left: box.left,
          top: box.top,
          height: box.height,
        });
      }
    }
    return rows;
  });
}

function eraseEdge(
  ctx: CanvasRenderingContext2D,
  width: number,
  edge: number,
  inside: number,
) {
  if (edge === inside) return;
  const fade = ctx.createLinearGradient(0, edge, 0, inside);
  fade.addColorStop(0, "#000");
  fade.addColorStop(1, "transparent");
  ctx.fillStyle = fade;
  ctx.fillRect(0, Math.min(edge, inside), width, Math.abs(inside - edge));
}

/**
 * Draws the words that are on screen, exactly where they are, so an effect can
 * carry them off after the letter itself has been cleared. Returns null when
 * the browser cannot draw it: the letter still goes, without the effect.
 */
export function pictureLetter(
  field: HTMLTextAreaElement,
  { width, height }: { width: number; height: number },
): LetterPicture | null {
  try {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);

    // Holding the button has nudged the letter. Measure it at rest, and draw
    // it nudged.
    const style = getComputedStyle(field);
    const nudge = new DOMMatrix(style.transform);
    const opacity = Number(style.opacity);
    field.style.transform = "none";
    const view = field.getBoundingClientRect();
    const edges = fadingEdges(field);
    const middleX = view.left + view.width / 2;
    const middleY = view.top + view.height / 2;

    ctx.scale(ratio, ratio);
    ctx.translate(middleX, middleY);
    ctx.transform(nudge.a, nudge.b, nudge.c, nudge.d, nudge.e, nudge.f);
    ctx.translate(-middleX, -middleY);
    ctx.beginPath();
    ctx.rect(0, view.top, width, view.height);
    ctx.clip();

    ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ctx.fillStyle = "#fff";
    for (const row of visibleRows(field)) {
      const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } =
        ctx.measureText(row.text);
      ctx.fillText(row.text, row.left, row.top + (row.height + up - down) / 2);
    }

    ctx.globalCompositeOperation = "destination-out";
    eraseEdge(ctx, width, view.top, view.top + edges.top);
    eraseEdge(ctx, width, view.bottom, view.bottom - edges.bottom);
    return { canvas, opacity };
  } catch {
    return null;
  }
}
