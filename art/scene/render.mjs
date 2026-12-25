// Draws what `drawings.json` lists into `out/`, one picture for each drawing.
// Run from this folder: node render.mjs [how the names start of those to draw]
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const here = (path) => new URL(path, import.meta.url);

const [start = ""] = process.argv.slice(2);
const sets = JSON.parse(await readFile(here("drawings.json"), "utf8"));
const shader = await readFile(here("scene.glsl"), "utf8");
await mkdir(here("out/"), { recursive: true });

// The drawings are made by a shader, so this needs a real graphics card.
const browser = await chromium.launch({
  args: ["--use-angle=gl", "--enable-gpu", "--ignore-gpu-blocklist"],
});
for (const { w, h, jobs: all } of sets) {
  const jobs = all.filter(({ name }) => name.startsWith(start));
  if (!jobs.length) continue;
  const page = await browser.newPage();
  await page.goto(here("render.html").href);
  await page.evaluate(([w, h, shader]) => window.init(w, h, shader), [w, h, shader]);
  for (const job of jobs) {
    const picture = await page.evaluate((job) => window.layer(job), job);
    await writeFile(here(`out/${job.name}.png`), Buffer.from(picture.split(",")[1], "base64"));
  }
  console.log(`${jobs.length} drawings of ${w} by ${h}`);
  await page.close();
}
await browser.close();
