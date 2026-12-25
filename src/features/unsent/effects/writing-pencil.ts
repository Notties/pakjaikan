import { locate } from "./letter-picture";
import { clamp } from "./math";
import { prefersReducedMotion } from "./motion";
import { createPencil, GRAPHITE, newSheet, showPaper } from "./scene/pencil";
import { useSky } from "./sky";

/** Milliseconds it takes to write one letter. */
const DRAW = 260;
/** Milliseconds without a change before the pencil starts to nod. */
const SETTLES = 420;
/** Milliseconds to keep following the page. Longer than its own movements. */
const FOLLOW = 1000;
const MOST_FRESH = 8;
/** Only for the drawing below, in its own units. The point is at 4, 4. */
const SHEET = 64;

export interface WritingPencil {
  /** The letter changed. `typed` is where, unless it was pasted or removed. */
  write: (typed: { from: number; to: number } | null) => void;
  /** The page may have moved. */
  follow: () => void;
  stop: () => void;
}

interface Fresh {
  from: number;
  to: number;
  since: number;
  boxes: DOMRect[];
  /** Paper over letters that are still being written. */
  covers: HTMLElement[];
}

function drawPencil(night: boolean) {
  const { canvas, ctx } = newSheet(SHEET, SHEET, 2);
  const pencil = createPencil(ctx, night);
  const box = (left: number, right: number, color: string) =>
    pencil.shape(
      [[left, -5], [left, -5], [right, -5], [right, -5], [right, 5], [right, 5], [left, 5], [left, 5]],
      color,
      1.4,
    );
  ctx.translate(4, 4);
  ctx.rotate(Math.PI * 0.29);
  pencil.shape([[61, -5], [61, -5], [67, -5], [69, 0], [67, 5], [61, 5], [61, 5]], "#dfaca6", 1.6);
  box(56, 61, "#dedee0");
  box(13, 56, "#bfd3b9");
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = "#9dba98";
  ctx.fillRect(14, 1.4, 41, 3);
  ctx.globalAlpha = 1;
  pencil.shape([[1, 0], [1, 0], [13, -5], [13, -5], [13, 5], [13, 5]], "#f5e8d8", 1.6);
  ctx.fillStyle = GRAPHITE;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(5, -2.1);
  ctx.lineTo(5, 2.1);
  ctx.fill();
  showPaper(ctx, 0.2);
  return canvas;
}

/**
 * Stands in for the caret and for the colour of selected words. A thin line
 * blinks where the next letter goes. After the last word a small pencil waits
 * beside it and writes along. In the middle of a letter that would cover the
 * line below, so the line stands there alone. `mark` is the place beside the question that an
 * empty page asks.
 *
 * Returns null with reduced motion, or when the browser cannot draw. The real
 * caret is still there then.
 */
export function startWritingPencil(
  field: HTMLTextAreaElement,
  host: HTMLElement,
  mark: HTMLElement,
): WritingPencil | null {
  if (prefersReducedMotion()) return null;
  let drawing: HTMLCanvasElement;
  try {
    drawing = drawPencil(useSky.getState().night);
  } catch {
    return null;
  }

  const pencil = document.createElement("span");
  pencil.className = "writing-pencil";
  pencil.append(drawing);
  const line = document.createElement("span");
  line.className = "writing-line";
  const picked = document.createElement("div");
  picked.className = "writing-picked";
  host.append(picked, line, pencil);
  field.toggleAttribute("data-drawn-caret", true);

  let request = 0;
  let last = 0;
  let until = 0;
  let stale = true;
  let changedAt = -Infinity;
  let fresh: Fresh[] = [];
  let nod: Animation | null = null;

  /** Its lines are darker at night, so they stay clear on dark paper. */
  const forgetSky = useSky.subscribe(({ night }) => {
    setNodding(false);
    const next = drawPencil(night);
    drawing.replaceWith(next);
    drawing = next;
    follow();
  });

  /** Where the caret stands, and how the field was when that was measured. */
  let caret: { x: number; y: number; size: number } | null = null;
  let measured = { padding: 0, scroll: 0, fontSize: "", end: -1, length: -1, focused: false };
  /** Where the selected words are, one box for each line of them. */
  let chosen: DOMRect[] = [];
  let shows: "pencil" | "line" | "" = "";
  const point = { x: 0, y: 0 };
  const bar = { x: 0, y: 0 };

  /** From the window to the host, which a sheet over the page can shrink. */
  const placer = () => {
    const frame = host.getBoundingClientRect();
    const scale = frame.width / host.offsetWidth || 1;
    return ({ left, top, width, height }: DOMRect) =>
      new DOMRect(
        (left - frame.left) / scale,
        (top - frame.top) / scale,
        width / scale,
        height / scale,
      );
  };

  const uncover = (letters: Fresh[]) => {
    for (const { covers } of letters) for (const cover of covers) cover.remove();
  };

  const isFocused = () => document.activeElement === field;
  const isInView = (y: number) => {
    const view = placer()(field.getBoundingClientRect());
    return y > view.top && y < view.bottom + 4;
  };

  /** Colours the selected words, a little taller than they are. */
  const layWash = (size: number) => {
    const view = placer()(field.getBoundingClientRect());
    picked.style.width = `${view.width}px`;
    picked.style.height = `${view.height}px`;
    picked.style.transform = `translate(${view.x}px, ${view.y}px)`;
    const height = size * 1.5;
    picked.replaceChildren(
      ...chosen.map((box) => {
        const row = document.createElement("span");
        const left = Math.max(0, box.x - view.x - 4);
        const right = Math.min(view.width, box.right - view.x + 4);
        row.style.width = `${Math.max(0, right - left)}px`;
        row.style.height = `${height}px`;
        row.style.left = `${left}px`;
        row.style.top = `${box.y + box.height / 2 - view.y - height / 2}px`;
        return row;
      }),
    );
  };

  const measure = () => {
    stale = false;
    const { value, selectionStart, selectionEnd: end } = field;
    const style = getComputedStyle(field);
    const before = caret;
    const focused = isFocused();
    measured = {
      padding: parseFloat(style.paddingTop),
      scroll: field.scrollTop,
      fontSize: style.fontSize,
      end,
      length: value.length,
      focused,
    };
    const place = placer();
    const selects = focused && selectionStart !== end;
    if (selects) {
      const { boxes } = locate(field, end, [{ from: selectionStart, to: end }]);
      chosen = boxes[0].map(place);
      layWash(parseFloat(style.fontSize));
    }
    picked.toggleAttribute("data-shown", selects);
    if (selectionStart !== end || (value && !focused)) {
      caret = null;
      return;
    }
    const size = parseFloat(style.fontSize);
    if (value) {
      const found = locate(field, end, fresh);
      fresh.forEach((letter, i) => (letter.boxes = found.boxes[i].map(place)));
      const box = found.caret && place(found.caret);
      caret = box ? { x: box.x, y: box.y + box.height / 2, size } : null;
    } else {
      const box = place(mark.getBoundingClientRect());
      caret = { x: box.x, y: box.y + box.height / 2, size };
    }
    if (before && caret && Math.hypot(before.x - caret.x, before.y - caret.y) > 1)
      changedAt = performance.now();
  };

  /** Lifts the point a little and puts it back, for as long as it waits. */
  const setNodding = (nodding: boolean) => {
    if (nodding === (nod !== null)) return;
    if (nodding) {
      nod = drawing.animate(
        [
          { transform: "none", easing: "ease-in-out" },
          { transform: "translate(2.2px, -4.5px) rotate(-5deg)", easing: "ease-in-out" },
          { transform: "none" },
        ],
        { duration: 2600, iterations: Infinity },
      );
      return;
    }
    const { transform } = getComputedStyle(drawing);
    nod?.cancel();
    nod = null;
    drawing.animate([{ transform }, { transform: "none" }], 140);
  };

  const coverUp = (now: number, shift: number) => {
    uncover(fresh.filter(({ since }) => now - since >= DRAW));
    fresh = fresh.filter(({ since }) => now - since < DRAW);
    for (const letter of fresh) {
      const written = (now - letter.since) / DRAW;
      while (letter.covers.length > letter.boxes.length) letter.covers.pop()!.remove();
      letter.boxes.forEach((box, i) => {
        let cover = letter.covers[i];
        if (!cover) {
          cover = document.createElement("span");
          cover.className = "writing-cover";
          letter.covers.push(cover);
          host.prepend(cover);
        }
        const from = box.x + box.width * written;
        cover.style.width = `${Math.max(0, box.right - from + 2)}px`;
        cover.style.height = `${box.height}px`;
        cover.style.transform = `translate(${from - 2}px, ${box.y + shift}px)`;
      });
    }
  };

  const paint = (now: number) => {
    const dt = clamp((now - last) / 1000, 0.001, 0.05);
    last = now;
    const style = getComputedStyle(field);
    if (stale || style.fontSize !== measured.fontSize) measure();

    // The letter glides to its new middle, and what is drawn here goes along.
    const shift = field.value
      ? parseFloat(style.paddingTop) - measured.padding - (field.scrollTop - measured.scroll)
      : 0;
    coverUp(now, shift);
    picked.style.setProperty("--shift", `${shift}px`);
    for (const edge of ["--fade-top", "--fade-bottom"])
      picked.style.setProperty(edge, field.style.getPropertyValue(edge));

    const atEnd = field.selectionEnd >= field.value.length;
    const inView = caret !== null && (!field.value || isInView(caret.y + shift));
    const next = !inView ? "" : atEnd ? "pencil" : "line";
    const waiting = now - changedAt > SETTLES && !fresh.length;

    const newest = next === "pencil" ? fresh.at(-1) : undefined;
    const box = newest?.boxes.at(-1);
    const written = newest ? clamp((now - newest.since) / DRAW) : 1;
    const tip = box && box.x + box.width * written;
    if (caret && next === "pencil") {
      const x = tip ?? caret.x + 6;
      const wobble = box ? Math.sin(written * Math.PI * 3) * box.height * 0.13 : 0;
      const y = caret.y + caret.size * (box ? 0.28 : 0.42) + wobble + shift;
      const pace = shows === "pencil" ? 1 - Math.exp(-dt * (box ? 24 : 13)) : 1;
      point.x += (x - point.x) * pace;
      point.y += (y - point.y) * pace;
      pencil.style.transform = `translate(${point.x}px, ${point.y}px)`;
    }
    if (caret && next) {
      const height = caret.size * 1.18;
      const y = caret.y - height / 2 + shift;
      // Along a line it glides. On another line it fades in where it belongs.
      const near = shows !== "" && Math.abs(y - bar.y) < caret.size;
      if (shows && !near) line.animate([{ opacity: 0 }, { opacity: 1 }], 320);
      bar.x += ((tip ?? caret.x) - bar.x) * (near ? 1 - Math.exp(-dt * 24) : 1);
      bar.y = y;
      line.style.height = `${height}px`;
      line.style.transform = `translate(${bar.x}px, ${y}px)`;
    }
    if (next !== shows) host.dataset.shows = shows = next;
    host.toggleAttribute("data-waiting", waiting);
    setNodding(shows === "pencil" && waiting);
  };

  const frame = (now: number) => {
    paint(now);
    request = now < until ? requestAnimationFrame(frame) : 0;
  };
  const wake = () => {
    until = performance.now() + FOLLOW;
    if (request) return;
    last = performance.now();
    request = requestAnimationFrame(frame);
  };
  const follow = () => {
    stale = true;
    wake();
  };
  const onSelect = () => {
    const same =
      field.selectionStart === field.selectionEnd &&
      field.selectionEnd === measured.end &&
      field.value.length === measured.length &&
      isFocused() === measured.focused;
    if (!same || !caret) follow();
  };

  document.addEventListener("selectionchange", onSelect);
  field.addEventListener("focus", follow);
  field.addEventListener("blur", follow);
  field.addEventListener("scroll", wake);
  const sizes = new ResizeObserver(follow);
  sizes.observe(host);
  // The question changes now and then, and the pencil waits beside it.
  if (mark.parentElement) sizes.observe(mark.parentElement);
  follow();

  return {
    write(typed) {
      const now = performance.now();
      changedAt = now;
      if (!typed || typed.to < field.value.length) {
        uncover(fresh);
        fresh = [];
      }
      if (typed && isFocused()) {
        fresh.push({ ...typed, since: now, boxes: [], covers: [] });
        uncover(fresh.splice(0, fresh.length - MOST_FRESH));
      }
      // Before the browser paints, so a new letter never flashes up whole.
      stale = true;
      wake();
      paint(now);
    },
    follow,
    stop() {
      cancelAnimationFrame(request);
      forgetSky();
      sizes.disconnect();
      document.removeEventListener("selectionchange", onSelect);
      field.removeEventListener("focus", follow);
      field.removeEventListener("blur", follow);
      field.removeEventListener("scroll", wake);
      field.removeAttribute("data-drawn-caret");
      host.replaceChildren();
    },
  };
}
