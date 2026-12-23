import type { LetterPicture } from "../model/unsent.store";
import { clamp } from "./math";

const MAX_PIXEL_RATIO = 2;
/** How far a long letter fades at the edges of its field, in pixels. */
const FADE = { top: 26, topWhileWriting: 150, bottom: 50 };

interface Row {
  text: string;
  left: number;
  right: number;
  top: number;
  height: number;
}

/**
 * A text field cannot say where its own words are, so a hidden copy is laid
 * out in the same place, measured, and removed before the browser paints.
 */
function measure<T>(
  field: HTMLTextAreaElement,
  css: string,
  read: (text: Text) => T,
) {
  const copy = document.createElement("div");
  copy.className = field.className;
  copy.setAttribute("aria-hidden", "true");
  copy.style.cssText = `position:absolute;left:0;width:${field.clientWidth}px;height:auto;mask:none;visibility:hidden;${css}`;
  const text = document.createTextNode(field.value);
  copy.append(text);
  field.after(copy);
  try {
    return read(text);
  } finally {
    copy.remove();
  }
}

/** How tall the writing would be at its usual size. */
export const writingHeight = (field: HTMLTextAreaElement) =>
  measure(field, "top:0;padding:0", (text) => {
    // An empty letter still has the line the caret waits on.
    if (!text.data || text.data.endsWith("\n")) text.appendData("x");
    const range = document.createRange();
    range.selectNodeContents(text);
    return range.getBoundingClientRect().height;
  });

/**
 * How much of a long letter's top and bottom should fade. Older lines fade the
 * most at the end of the letter, and come back when someone scrolls up.
 */
export function fadingEdges(field: HTMLTextAreaElement) {
  const above = field.scrollTop;
  const below = Math.max(0, field.scrollHeight - field.clientHeight - above);
  const furthest = Math.min(FADE.topWhileWriting, field.clientHeight * 0.55);
  const writing = clamp(1 - below / 120);
  return {
    top: Math.min(FADE.top + (furthest - FADE.top) * writing, above * 1.6),
    bottom: clamp(below - 10, 0, FADE.bottom),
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

/** Lays the copy exactly over the words, scrolled as far as they are. */
function measureInPlace<T>(field: HTMLTextAreaElement, read: (text: Text) => T) {
  const { font, paddingTop } = getComputedStyle(field);
  const place = `top:${-field.scrollTop}px;padding-top:${paddingTop};font:${font}`;
  return measure(field, place, read);
}

/** Where the caret stands, and where some of the characters are, on screen. */
export function locate(
  field: HTMLTextAreaElement,
  caretAt: number,
  ranges: readonly { from: number; to: number }[],
) {
  const { right } = field.getBoundingClientRect();
  return measureInPlace(field, (text) => {
    const range = document.createRange();
    const boxesOf = (from: number, to: number) => {
      range.setStart(text, from);
      range.setEnd(text, to);
      return [...range.getClientRects()].filter((box) => box.width > 0.5);
    };
    const boxes = ranges.map(({ from, to }) => boxesOf(from, to));

    // A last empty line needs something on it to have a place.
    if (text.data.endsWith("\n")) text.appendData("\u200b");
    let caret: DOMRect | undefined;
    if (caretAt > 0 && text.data[caretAt - 1] !== "\n")
      // Marks above and below Thai letters have no width, so look back a little.
      for (let back = 1; back < 5 && back <= caretAt && !caret; back++) {
        const box = boxesOf(caretAt - back, caretAt).at(-1);
        // Spaces at the end of a full line hang outside it. The caret does not.
        if (box)
          caret = new DOMRect(Math.min(box.right, right - 3), box.top, 0, box.height);
      }
    if (!caret && caretAt < text.length) {
      range.setStart(text, caretAt);
      range.setEnd(text, caretAt + 1);
      caret = range.getClientRects()[0];
    }
    return { boxes, caret };
  });
}

function visibleRows(field: HTMLTextAreaElement) {
  const view = field.getBoundingClientRect();
  return measureInPlace(field, (text) => {
    const rows: Row[] = [];
    const range = document.createRange();
    const letters = new Intl.Segmenter(undefined, { granularity: "grapheme" });
    // Starts a little early, out of sight, so no visible letter is cut in half.
    const start = Math.max(0, firstVisible(text, range, view.top + 2) - 32);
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
        row.right = Math.max(row.right, box.right);
      } else {
        rows.push({
          text: segment,
          left: box.left,
          right: box.right,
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
  { left, width }: { left: number; width: number },
  edge: number,
  inside: number,
) {
  if (edge === inside) return;
  const fade = ctx.createLinearGradient(0, edge, 0, inside);
  fade.addColorStop(0, "#000");
  fade.addColorStop(1, "transparent");
  ctx.fillStyle = fade;
  ctx.fillRect(left, Math.min(edge, inside), width, Math.abs(inside - edge));
}

/** The part of the page the rows cover, with room for tails and tall marks. */
function around(
  rows: readonly Row[],
  view: DOMRect,
  page: { width: number; height: number },
  ratio: number,
) {
  const room = Math.max(...rows.map((row) => row.height));
  // On whole pixels, so that the words stay as sharp as they were.
  const snap = (value: number) => Math.floor(value * ratio) / ratio;
  const left = snap(Math.max(0, Math.min(...rows.map((row) => row.left)) - room));
  const top = snap(Math.max(0, view.top, rows[0].top - room));
  const right = Math.min(page.width, Math.max(...rows.map((row) => row.right)) + room);
  const last = rows[rows.length - 1];
  const bottom = Math.min(page.height, view.bottom, last.top + last.height + room);
  return { left, top, width: right - left, height: bottom - top };
}

/**
 * Draws the words that are on screen, exactly where they are, so an effect can
 * carry them off after the letter itself has been cleared. Returns null when
 * the browser cannot draw it: the letter still goes, without the effect.
 */
export function pictureLetter(
  field: HTMLTextAreaElement,
  page: { width: number; height: number },
): LetterPicture | null {
  try {
    const rows = visibleRows(field);
    if (!rows.length) return null;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    const style = getComputedStyle(field);
    const view = field.getBoundingClientRect();
    const box = around(rows, view, page, ratio);
    canvas.width = Math.ceil(box.width * ratio);
    canvas.height = Math.ceil(box.height * ratio);

    const edges = fadingEdges(field);

    ctx.scale(ratio, ratio);
    ctx.translate(-box.left, -box.top);
    ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ctx.fillStyle = style.color;
    for (const row of rows) {
      const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } =
        ctx.measureText(row.text);
      ctx.fillText(row.text, row.left, row.top + (row.height + up - down) / 2);
    }

    ctx.globalCompositeOperation = "destination-out";
    eraseEdge(ctx, box, view.top, view.top + edges.top);
    eraseEdge(ctx, box, view.bottom, view.bottom - edges.bottom);
    return {
      canvas,
      ratio,
      left: box.left,
      top: box.top,
      width: canvas.width / ratio,
      height: canvas.height / ratio,
      opacity: Number(style.opacity),
    };
  } catch {
    return null;
  }
}
