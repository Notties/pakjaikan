import frames from "./pictures/frames.json";

/*
 * The drawings, made in `art/scene`. Each sheet holds many of them, and
 * `frames.json` says where. The site loads what it needs for the hour: first
 * what the opening shows, and the rest while that plays.
 */

const FILES = {
  day: new URL("./pictures/day.webp", import.meta.url),
  "day-near": new URL("./pictures/day-near.webp", import.meta.url),
  "day-later": new URL("./pictures/day-later.webp", import.meta.url),
  cat: new URL("./pictures/cat.webp", import.meta.url),
  "cat-tail": new URL("./pictures/cat-tail.webp", import.meta.url),
  night: new URL("./pictures/night.webp", import.meta.url),
  "night-near": new URL("./pictures/night-near.webp", import.meta.url),
  "night-later": new URL("./pictures/night-later.webp", import.meta.url),
  birds: new URL("./pictures/birds.webp", import.meta.url),
  "day-empty": new URL("./pictures/day-empty.webp", import.meta.url),
  "night-empty": new URL("./pictures/night-empty.webp", import.meta.url),
};
export type SheetName = keyof typeof FILES;
export type PictureName = keyof typeof frames;

interface Hour {
  now: readonly SheetName[];
  /** Only for the opening. */
  near?: SheetName;
  later: readonly SheetName[];
}

export const SHEETS: Record<"day" | "night", Hour> = {
  day: { now: ["day", "birds"], near: "day-near", later: ["cat", "cat-tail", "day-later"] },
  night: { now: ["night", "birds"], near: "night-near", later: ["night-later"] },
};

/** The same place while nobody sits there. */
export const EMPTY_SHEETS: typeof SHEETS = {
  day: { now: ["day", "day-empty", "birds"], later: SHEETS.day.later },
  night: { now: ["night", "night-empty"], later: [] },
};

/** Kept while the site is open, so that another language has them at once. */
const sheets = new Map<SheetName, ImageBitmap>();
const loading = new Map<SheetName, Promise<void>>();

async function fetchSheet(name: SheetName) {
  const answer = await fetch(FILES[name]);
  if (!answer.ok) throw new Error(`No drawing: ${name}`);
  sheets.set(name, await createImageBitmap(await answer.blob()));
}

/** Loads what is not here yet. Fails when a drawing does not come. */
export async function loadSheets(names: readonly SheetName[]) {
  await Promise.all(
    names.map((name) => {
      if (sheets.has(name)) return;
      let request = loading.get(name);
      if (!request) {
        request = fetchSheet(name).finally(() => loading.delete(name));
        loading.set(name, request);
      }
      return request;
    }),
  );
}

export const hasSheets = (names: readonly SheetName[]) =>
  names.every((name) => sheets.has(name));

/** Gives the memory of a large sheet back once it has been seen. */
export function dropSheet(name: SheetName) {
  sheets.get(name)?.close();
  sheets.delete(name);
}

const aMoment = () => new Promise((resolve) => setTimeout(resolve, 120));

/** Hands the sheets to the graphics card one by one, so nothing stutters later. */
export async function warmSheets(
  ctx: CanvasRenderingContext2D,
  names: readonly SheetName[],
) {
  for (const name of names) {
    const sheet = sheets.get(name);
    if (!sheet) continue;
    ctx.save();
    ctx.globalAlpha = 0.004;
    ctx.drawImage(sheet, 0, 0, 1, 1);
    ctx.restore();
    await aMoment();
  }
}

/** Draws one frame where it belongs. Leaves it out while its sheet is on its way. */
export function draw(
  ctx: CanvasRenderingContext2D,
  name: PictureName,
  frame = 0,
  from?: CanvasImageSource,
) {
  const picture = frames[name];
  const sheet = from ?? sheets.get(picture.sheet as SheetName);
  if (!sheet) return;
  const [left, top, width, height, x, y] = picture.frames[frame];
  ctx.drawImage(
    sheet,
    left, top, width, height,
    picture.x + x, picture.y + y, width, height,
  );
}

const countOf = (name: PictureName) => frames[name].frames.length;

/** Draws `first`, and `second` over it as far as `amount` from 0 to 1. */
function drawBoth(
  ctx: CanvasRenderingContext2D,
  name: PictureName,
  first: number,
  second: number,
  amount: number,
) {
  draw(ctx, name, first);
  if (amount <= 0.01) return;
  const { globalAlpha } = ctx;
  ctx.globalAlpha = globalAlpha * amount;
  draw(ctx, name, second);
  ctx.globalAlpha = globalAlpha;
}

/** A movement that repeats: `at` counts its rounds. */
export function drawRound(ctx: CanvasRenderingContext2D, name: PictureName, at: number) {
  const count = countOf(name);
  const frame = (((at % 1) + 1) % 1) * count;
  const first = Math.floor(frame) % count;
  drawBoth(ctx, name, first, (first + 1) % count, frame - Math.floor(frame));
}

/** A movement from its start, at 0, to its end, at 1. */
export function drawAlong(ctx: CanvasRenderingContext2D, name: PictureName, at: number) {
  const last = countOf(name) - 1;
  const frame = Math.min(last, Math.max(0, at * last));
  const first = Math.floor(frame);
  drawBoth(ctx, name, first, Math.min(last, first + 1), frame - first);
}

let nightBirds: HTMLCanvasElement | null = null;

/** One wing beat of a bird in the air. By night it takes the colour of the sky. */
export function drawWings(ctx: CanvasRenderingContext2D, beat: number, night: boolean) {
  const sheet = sheets.get("birds");
  if (!sheet) return;
  if (night && !nightBirds) {
    nightBirds = document.createElement("canvas");
    nightBirds.width = sheet.width;
    nightBirds.height = sheet.height;
    const tint = nightBirds.getContext("2d")!;
    tint.drawImage(sheet, 0, 0);
    tint.globalCompositeOperation = "source-atop";
    tint.fillStyle = "rgb(122 136 188 / 0.42)";
    tint.fillRect(0, 0, sheet.width, sheet.height);
  }
  const frame = Math.floor((((beat % 1) + 1) % 1) * 8) % 8;
  draw(ctx, "fly", frame, (night && nightBirds) || sheet);
}
