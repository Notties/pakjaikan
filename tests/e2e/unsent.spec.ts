import { expect, test as base, type Page } from "@playwright/test";

/** The page follows the clock of the device, so every test says what time it is. */
const test = base.extend<{ hour: number }>({
  hour: [10, { option: true }],
  page: async ({ page, hour }, run) => {
    await page.addInitScript((hour) => {
      Object.assign(window, { hour });
      Date.prototype.getHours = () => (window as unknown as { hour: number }).hour;
      Date.prototype.getMinutes = () => 0;
    }, hour);
    await run(page);
  },
});

/** Moves the clock. The page looks at it again when someone comes back to it. */
const setHour = (page: Page, hour: number) =>
  page.evaluate((hour) => {
    Object.assign(window, { hour });
    document.dispatchEvent(new Event("visibilitychange"));
  }, hour);

const LETTER = "Fictional words, line one.\nบรรทัดที่สองเป็นเรื่องสมมติ 💌";
const MARKERS = ["Fictional", "สมมติ"];
/** Longer than the pause that tells a second press from a double click. */
const A_MOMENT = 600;

const letter = (page: Page) => page.getByLabel("Your letter", { exact: true });
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const closing = (page: Page) =>
  page.getByRole("heading", { name: "Some things can rest here." });

/**
 * The opening has to be watched to its end, which takes a while. A window that
 * changes size cuts it short, so that is what most tests do.
 */
async function pastOpening(page: Page) {
  await expect(page.locator("[data-opening=waiting]")).toHaveCount(0, { timeout: 15_000 });
  if (await page.locator("[data-opening=asking]").count()) {
    await page.locator(".doorstep").click();
    await expect(page.locator(":is([data-opening=asking], [data-opening=waiting])")).toHaveCount(0);
  }
  const size = page.viewportSize()!;
  if (await page.locator("[data-opening]").count())
    await page.setViewportSize({ ...size, height: size.height - 1 });
  await expect(page.locator("[data-opening]")).toHaveCount(0);
  await page.setViewportSize(size);
}

async function arrive(page: Page, path = "/en") {
  await page.goto(path);
  await pastOpening(page);
}

async function write(page: Page, content = LETTER) {
  await arrive(page);
  await letter(page).fill(content);
}

async function release(page: Page) {
  await button(page, "Hold to let go").click();
  await page.waitForTimeout(A_MOMENT);
  await button(page, "Press again to let go").click();
}

/** A letter goes after five seconds. Slow computers count them more slowly. */
const A_HOLD = 12_000;

async function pressDown(page: Page) {
  const box = (await button(page, "Hold to let go").boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
}

const popup = (page: Page) => page.getByRole("dialog");
/** The three dots at the bottom, which have everything else behind them. */
const dots = (page: Page) => page.locator(".dots");
/** The small box above the dots. */
const box = (page: Page) => page.locator(".popover");
async function openPrivacy(page: Page) {
  await dots(page).click();
  await box(page).getByRole("link", { name: "Privacy" }).click();
  await expect(popup(page).getByText("While you write")).toBeVisible();
}

/** The row in the box that unfolds the languages. */
const languages = (page: Page) => box(page).getByRole("button", { name: "Language English" });

/** How much of the scene has been drawn on, as a number of pixels. */
const inkOnScene = (page: Page, from = 0, to = 1) =>
  page.getByTestId("scene").evaluate(
    (canvas: HTMLCanvasElement, [from, to]) => {
      const top = Math.round(canvas.height * from);
      const { data } = canvas
        .getContext("2d")!
        .getImageData(0, top, canvas.width, Math.round(canvas.height * (to - from)));
      let ink = 0;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 40) ink++;
      return ink;
    },
    [from, to],
  );

test("the page is ready to write once the opening is over", async ({ page }, info) => {
  await arrive(page);
  await expect(page.getByText("How was your day?")).toBeVisible();
  await expect(button(page, "Hold to let go")).toBeDisabled();
  if (info.project.name === "phone") await letter(page).tap();
  await expect(letter(page)).toBeFocused();

  await page.keyboard.type("Fictional");
  await expect(letter(page)).toHaveValue("Fictional");
  await expect(page.getByText("How was your day?")).toBeHidden();
  await expect(button(page, "Hold to let go")).toBeEnabled();

  await letter(page).fill("");
  await expect(page.getByText("How was your day?")).toBeVisible();
});

test("the whole journey, then another empty letter", async ({ page }) => {
  await write(page);
  await release(page);
  await expect(letter(page)).toHaveCount(0);
  await expect(closing(page)).toBeFocused({ timeout: 12_000 });

  await button(page, "Write another letter").click();
  await expect(letter(page)).toHaveValue("");
  await expect(letter(page)).toBeFocused();
});

test("the journey works in Thai", async ({ page }) => {
  await arrive(page, "/th");
  await expect(page.locator("html")).toHaveAttribute("lang", "th");
  await page.getByLabel("เขียนตรงนี้").fill("เรื่องสมมติที่ไม่เคยเล่า");
  await button(page, "กดค้างไว้เพื่อปล่อยไป").click();
  await expect(page.getByText("ปล่อยไปแล้ว จะเอากลับมาไม่ได้นะ")).toBeVisible();
  await page.waitForTimeout(A_MOMENT);
  await button(page, "กดอีกครั้งเพื่อปล่อยไป").click();
  await expect(
    page.getByRole("heading", { name: "บางเรื่อง วางไว้ตรงนี้ก็ได้" }),
  ).toBeVisible({ timeout: 12_000 });
  await button(page, "เขียนอีกเรื่อง").click();
  await expect(page.getByLabel("เขียนตรงนี้")).toHaveValue("");
});

test("without its scripts the page still becomes a place to write", async ({ page }) => {
  await page.route("**/*.js", (route) => route.abort());
  await page.goto("/en");
  await expect(letter(page)).toBeHidden();
  // Fifteen seconds of waiting, all at once.
  await page.evaluate(() =>
    document.getAnimations().forEach((animation) => {
      if (animation instanceof CSSAnimation && /unseen|unreachable/.test(animation.animationName))
        animation.finish();
    }),
  );
  await expect(letter(page)).toBeVisible();
  await expect(dots(page)).toBeVisible();
});

test("words typed at the very moment the page starts up are kept", async ({ page }) => {
  // React marks the field as its own just before the page can hear it. Typing
  // in that gap once emptied the letter.
  await page.addInitScript(() => {
    const define = Object.defineProperty;
    const setValue = Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      "value",
    )!.set!;
    let typed = false;
    Object.defineProperty = function (target, key, descriptor) {
      const result = define(target, key, descriptor);
      if (!typed && key === "value" && target instanceof HTMLTextAreaElement) {
        typed = true;
        queueMicrotask(() => {
          setValue.call(target, "Fictional");
          target.dispatchEvent(new Event("input", { bubbles: true }));
        });
      }
      return result;
    } as typeof Object.defineProperty;
  });
  await page.goto("/en");
  await expect(button(page, "Hold to let go")).toBeEnabled();
  await expect(letter(page)).toHaveValue("Fictional");
});

test("a blank letter cannot be released", async ({ page }) => {
  await write(page, "  \n  ");
  await expect(button(page, "Hold to let go")).toBeDisabled();
});

test("one press only asks, and the letter can still be edited", async ({ page }) => {
  await write(page);
  const warning = page.getByText("Once it's gone, it can't come back.");

  await button(page, "Hold to let go").click();
  await expect(warning).toBeVisible();
  await button(page, "Keep writing").click();
  await expect(warning).toHaveCount(0);
  await expect(letter(page)).toBeFocused();

  await button(page, "Hold to let go").click();
  await letter(page).press("End");
  await expect(warning).toHaveCount(0);
  await expect(letter(page)).toHaveValue(LETTER);

  await button(page, "Hold to let go").click();
  await page.keyboard.press("Escape");
  await expect(warning).toHaveCount(0);
});

test("a double click asks instead of releasing", async ({ page }) => {
  await write(page);
  await button(page, "Hold to let go").dblclick();
  await expect(button(page, "Press again to let go")).toBeVisible();
  await expect(letter(page)).toHaveValue(LETTER);
});

test("a long letter keeps the last line and the button in view", async ({ page }) => {
  await write(page, "The rain had just stopped. ".repeat(150));
  await letter(page).focus();
  await page.keyboard.press("Control+End");
  await page.keyboard.type("Fictional end");
  await expect(button(page, "Hold to let go")).toBeInViewport({ ratio: 1 });
  const { below, pageScrolls } = await page.evaluate(() => {
    const field = document.querySelector("textarea")!;
    return {
      below: field.scrollHeight - field.clientHeight - field.scrollTop,
      pageScrolls: document.documentElement.scrollHeight > innerHeight,
    };
  });
  expect(below).toBeLessThanOrEqual(2);
  expect(pageScrolls).toBe(false);
});

test("the draft survives a language switch and a look at privacy", async ({ page }) => {
  await write(page);
  await openPrivacy(page);
  await button(page, "Back to your letter").click();
  await expect(popup(page)).toHaveCount(0);
  await expect(letter(page)).toHaveValue(LETTER);

  await dots(page).click();
  await languages(page).click();
  await box(page).getByRole("link", { name: "ไทย" }).click();
  await expect(page.getByLabel("เขียนตรงนี้")).toHaveValue(LETTER);
  await expect(page.locator("html")).toHaveAttribute("lang", "th");
  await expect(page).toHaveTitle(/เขียนเรื่องในใจ/);
});

test("three dots open a small box right above them", async ({ page }) => {
  await write(page);
  await expect(page.getByRole("link", { name: "Need to talk to someone?" })).toHaveCount(0);
  await expect(box(page)).toBeHidden();
  await expect(dots(page)).toHaveAttribute("aria-expanded", "false");
  await dots(page).click();
  await expect(box(page)).toHaveCSS("opacity", "1");
  await expect(dots(page)).toHaveAttribute("aria-expanded", "true");
  await page.waitForTimeout(A_MOMENT);
  const above = (await box(page).boundingBox())!;
  const below = (await dots(page).boundingBox())!;
  expect(above.y + above.height).toBeLessThanOrEqual(below.y);
  expect(below.y - above.y - above.height).toBeLessThan(20);
  expect(Math.abs(above.x + above.width / 2 - below.x - below.width / 2)).toBeLessThan(2);
  // The page stays as it was: it is neither covered nor dimmed.
  expect(above.height).toBeLessThan(page.viewportSize()!.height * 0.35);
  await expect(page.locator(".page")).toHaveCSS("opacity", "1");
  for (const thing of [
    box(page).getByRole("button", { name: /^Turn sound/ }),
    languages(page),
    box(page).getByRole("button", { name: "About" }),
    box(page).getByRole("link", { name: "Privacy" }),
  ]) {
    expect((await thing.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await expect(thing.locator("svg").first()).toBeVisible();
  }

  await dots(page).click();
  await expect(box(page)).toBeHidden();
  await dots(page).click();
  await expect(box(page)).toBeVisible();
  await page.mouse.click(8, 200);
  await expect(box(page)).toBeHidden();
  await expect(letter(page)).toHaveValue(LETTER);
});

test("the languages unfold in the box, and fold away again", async ({ page }) => {
  await arrive(page);
  await dots(page).click();
  const thai = box(page).getByRole("link", { name: "ไทย" });
  const english = box(page).getByRole("button", { name: "English", exact: true });
  await expect(languages(page)).toHaveAttribute("aria-expanded", "false");
  await expect(thai).toBeHidden();

  await languages(page).click();
  await expect(languages(page)).toHaveAttribute("aria-expanded", "true");
  await page.waitForTimeout(A_MOMENT);
  await expect(english).toHaveAttribute("aria-current", "true");
  for (const option of [thai, english])
    expect((await option.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await expect(box(page)).toBeInViewport({ ratio: 1 });

  // The one in use changes nothing.
  await english.click();
  await expect(thai).toBeHidden();
  expect(new URL(page.url()).pathname).toBe("/en");

  // Closed with the box, and not left open for the next time.
  await languages(page).click();
  await dots(page).click();
  await expect(thai).toBeHidden();
  await dots(page).click();
  await expect(box(page)).toBeVisible();
  await expect(thai).toBeHidden();
});

test("about says what the site is for, over the letter", async ({ page }) => {
  await write(page);
  await dots(page).click();
  await box(page).getByRole("button", { name: "About" }).click();
  await expect(box(page)).toBeHidden();
  await expect(popup(page)).toHaveAccessibleName("Tell me about this place");
  await expect(popup(page).getByRole("blockquote")).toBeVisible();
  // The line stands on pencil shading.
  const shaded = await popup(page).locator("canvas").evaluate((canvas: HTMLCanvasElement) => {
    const { data } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
    return data.filter((value, i) => i % 4 === 3 && value > 40).length / (data.length / 4);
  });
  expect(shaded).toBeGreaterThan(0.3);
  // A link that opened here would take the letter with it.
  const maker = popup(page).getByRole("link", { name: /^GitHub/ });
  await expect(maker).toHaveAttribute("href", "https://github.com/Notties");
  await expect(maker).toHaveAttribute("target", "_blank");
  await expect(maker).toHaveAttribute("rel", /noopener/);
  // Its own size, while the popup may still be growing to full size.
  expect(await maker.evaluate((link: HTMLElement) => link.offsetHeight)).toBeGreaterThanOrEqual(44);
  await button(page, "Back to your letter").click();
  await expect(popup(page)).toHaveCount(0);
  await expect(dots(page)).toBeFocused();
  await expect(letter(page)).toHaveValue(LETTER);
});

test("the box can be used and left with the keyboard", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "No hardware keyboard");
  await arrive(page);
  await dots(page).focus();
  await page.keyboard.press("Enter");
  await expect(box(page)).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(box(page).getByRole("button", { name: /^Turn sound/ })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(box(page)).toBeHidden();
  await expect(dots(page)).toBeFocused();
});

test("privacy opens over the page, and Escape or a press beside it puts it away", async ({ page }) => {
  await write(page);
  await openPrivacy(page);
  await expect(box(page)).toBeHidden();
  await expect(popup(page)).toHaveCSS("animation-duration", "0.85s");
  await expect(popup(page)).toHaveCSS("opacity", "1");
  expect(new URL(page.url()).pathname).toBe("/en");
  await page.keyboard.press("Escape");
  await expect(popup(page)).toHaveCount(0);
  await expect(dots(page)).toBeFocused();

  await openPrivacy(page);
  await page.waitForTimeout(A_MOMENT * 2);
  const { x, y, width } = (await popup(page).boundingBox())!;
  await page.mouse.click(x + width / 2, y + 12);
  await page.waitForTimeout(A_MOMENT);
  await expect(popup(page)).toBeVisible();
  await page.mouse.click(x + width / 2, 5);
  await expect(popup(page)).toHaveCount(0);
  await expect(letter(page)).toHaveValue(LETTER);
});

test("with a keyboard up, the dots stay beside the button", async ({ page }) => {
  await write(page);
  await page.setViewportSize({ width: 390, height: 420 });
  const more = (await dots(page).boundingBox())!;
  const letGo = (await button(page, "Hold to let go").boundingBox())!;
  expect(more.x + more.width).toBeLessThanOrEqual(letGo.x);
  expect(more.y).toBeGreaterThan(letGo.y - 10);
  await dots(page).click();
  await languages(page).click();
  await page.waitForTimeout(A_MOMENT);
  await expect(box(page)).toBeInViewport({ ratio: 1 });
});

test("writing again starts where letting go was", async ({ page }) => {
  await write(page);
  const before = (await button(page, "Hold to let go").boundingBox())!;
  await release(page);
  const next = button(page, "Write another letter");
  await expect(next).toBeVisible({ timeout: 12_000 });
  const after = (await next.boundingBox())!;
  expect(Math.abs(after.y - before.y)).toBeLessThan(2);
  expect(Math.abs(after.x + after.width / 2 - before.x - before.width / 2)).toBeLessThan(2);
});

test("privacy is a page of its own without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:4173/en");
  await dots(page).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "What happens to your letter",
  );
  await expect(page.getByRole("link", { name: "1323" })).toBeVisible();
  await context.close();
});

test("refreshing warns before losing a draft", async ({ page }) => {
  await write(page);
  const warned = page.waitForEvent("dialog");
  const reload = page.reload();
  const dialog = await warned;
  expect(dialog.type()).toBe("beforeunload");
  await dialog.accept();
  await reload;
  await page.goto("/en");
  await expect(letter(page)).toHaveValue("");
});

test("holding the button lets go, and lifting early does not", async ({ page }) => {
  await write(page);
  const warning = page.getByText("Once it's gone, it can't come back.");
  await pressDown(page);
  await expect(button(page, "Keep holding")).toBeVisible();
  await expect(warning).toBeVisible();
  await page.waitForTimeout(A_MOMENT);
  await page.mouse.up();
  await expect(warning).toHaveCount(0);
  await expect(letter(page)).toHaveValue(LETTER);
  await expect(letter(page)).toHaveCSS("opacity", "1");

  await pressDown(page);
  await expect(letter(page)).toHaveCount(0, { timeout: A_HOLD });
  await page.mouse.up();
  await expect(closing(page)).toBeVisible({ timeout: 12_000 });
});

test("flowers open while the button is held, and close when it is lifted", async ({ page }) => {
  await write(page);
  await page.waitForTimeout(1500);
  const before = await inkOnScene(page);
  await pressDown(page);
  // Lifts as soon as they show, well before the letter would go by itself.
  await expect
    .poll(() => inkOnScene(page), { intervals: [100] })
    .toBeGreaterThan(before * 1.05);
  await page.mouse.up();
  await expect(letter(page)).toHaveValue(LETTER);
  await expect.poll(() => inkOnScene(page)).toBeLessThan(before * 1.03);
});

test("the grass spreads to the edges while the button is held, and is gone afterwards", async ({
  page,
}) => {
  await write(page);
  await page.waitForTimeout(A_MOMENT);
  /** The last rows of the page, far from the bench. */
  const edge = () => inkOnScene(page, 0.96);
  expect(await edge()).toBe(0);
  await pressDown(page);
  const started = Date.now();
  await expect.poll(edge, { intervals: [100], timeout: A_HOLD }).toBeGreaterThan(2000);
  await expect(letter(page)).toHaveCount(0, { timeout: A_HOLD });
  expect(Date.now() - started).toBeGreaterThan(4500);
  await page.mouse.up();
  await expect.poll(edge, { timeout: 12_000 }).toBe(0);
});

/** What stands in for the caret, and where its point or its line is. */
const caret = (page: Page) =>
  page.getByTestId("writing").evaluate((host: HTMLElement) => {
    const shows = host.dataset.shows;
    const drawn = host.querySelector(shows === "line" ? ".writing-line" : ".writing-pencil")!;
    const { x, y } = drawn.getBoundingClientRect();
    return { shows, x, y };
  });

test("water colour spreads behind the button, and nothing of it stays", async ({ page }) => {
  await arrive(page);
  await letter(page).fill(LETTER);
  const wet = () =>
    page.locator("button .wash").evaluate((canvas: HTMLCanvasElement) => {
      const { width, height } = canvas;
      const { data } = canvas.getContext("2d")!.getImageData(0, 0, width, height);
      return data.filter((value, i) => i % 4 === 3 && value > 40).length / (width * height);
    });
  await button(page, "Hold to let go").hover();
  await page.mouse.down();
  await expect.poll(wet).toBeGreaterThan(0.25);
  await page.mouse.up();
  await expect.poll(wet).toBe(0);

  await button(page, "Hold to let go").hover();
  await page.mouse.down();
  await expect(letter(page)).toHaveCount(0, { timeout: A_HOLD });
  await page.mouse.up();
  await expect(page.locator(".left-behind")).toHaveCount(0);
});

test("a pencil waits beside the question, then after the last word", async ({ page }) => {
  await arrive(page);
  const question = (await page.getByText("How was your day?").boundingBox())!;
  await expect.poll(async () => (await caret(page)).shows).toBe("pencil");
  const waiting = await caret(page);
  expect(Math.abs(waiting.x - (question.x + question.width))).toBeLessThan(14);
  expect(waiting.y).toBeGreaterThan(question.y);
  expect(waiting.y).toBeLessThan(question.y + question.height);

  await letter(page).focus();
  await page.keyboard.type("Fictional words", { delay: 40 });
  await page.waitForTimeout(A_MOMENT);
  const middle = (await letter(page).boundingBox())!;
  const written = await caret(page);
  expect(written.shows).toBe("pencil");
  expect(written.x).toBeGreaterThan(middle.x + middle.width / 2 + 40);
  await expect(page.locator(".writing-cover")).toHaveCount(0);

  // The words are centred, so the pencil moves half as far as they grow.
  await page.keyboard.type(" and more", { delay: 40 });
  await page.waitForTimeout(A_MOMENT);
  expect((await caret(page)).x).toBeGreaterThan(written.x + 15);
});

test("in the middle of a letter a line stands where the pencil would cover words", async ({ page }) => {
  await write(page, "First.\nSecond.\nThird.");
  await letter(page).focus();
  const stand = (at: number) =>
    letter(page).evaluate(
      (field: HTMLTextAreaElement, at) => field.setSelectionRange(at, at),
      at,
    );
  await stand(8);
  await expect.poll(async () => (await caret(page)).shows).toBe("line");
  await page.waitForTimeout(A_MOMENT);
  const second = await caret(page);
  await stand(2);
  await page.waitForTimeout(A_MOMENT);
  const line = await letter(page).evaluate((field) => parseFloat(getComputedStyle(field).lineHeight));
  expect(Math.abs(second.y - (await caret(page)).y - line)).toBeLessThan(2);
  await stand(21);
  await expect.poll(async () => (await caret(page)).shows).toBe("pencil");
});

test("a line blinks where the next letter goes, and stays lit while someone types", async ({ page }) => {
  await arrive(page);
  await letter(page).focus();
  const line = page.locator(".writing-line");
  const lit = () => line.evaluate((line) => Number(getComputedStyle(line, "::before").opacity));
  await expect(line).toHaveCSS("opacity", "1");
  await expect.poll(lit, { intervals: [60] }).toBeLessThan(0.1);
  await expect.poll(lit, { intervals: [60] }).toBe(1);
  await page.keyboard.type("Fictional", { delay: 40 });
  expect(await lit()).toBe(1);
  await page.waitForTimeout(A_MOMENT);
  await expect.poll(lit, { intervals: [60] }).toBeLessThan(0.1);
});

test("selected words get a wash of their own, line by line", async ({ page }) => {
  await write(page, "First.\nSecond.\nThird.");
  await letter(page).focus();
  const wash = page.locator(".writing-picked");
  await expect(wash).toHaveCSS("opacity", "0");
  await page.keyboard.press("ControlOrMeta+A");
  await expect(wash).toHaveCSS("opacity", "1");
  await expect(wash.locator("span")).toHaveCount(3);
  await expect(page.locator(".writing-line")).toHaveCSS("opacity", "0");
  await page.keyboard.press("ArrowRight");
  await expect(wash).toHaveCSS("opacity", "0");
  await expect(page.locator(".writing-line")).toHaveCSS("opacity", "1");
});

test("typing, deleting and replacing quickly leaves nothing over the words", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await arrive(page);
  await letter(page).focus();
  for (let i = 0; i < 4; i++) {
    await page.keyboard.type("abcd");
    await page.keyboard.press("Backspace");
    await page.keyboard.type("x");
  }
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type("Bye");
  await expect(letter(page)).toHaveValue("Bye");
  await expect(page.locator(".writing-cover")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("reduced motion keeps the browser's own caret", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await write(page);
  await expect(page.locator(".writing-pencil")).toHaveCount(0);
  await expect(letter(page)).not.toHaveCSS("caret-color", "rgba(0, 0, 0, 0)");
});

/** The test browser plays without a touch. Real ones mostly wait, so this one waits too. */
async function listen(page: Page) {
  await page.addInitScript(() => {
    const counts = { contexts: 0, sounds: 0, strokes: 0 };
    Object.assign(window, { counts });
    // The browser's own answer is no use: looking at the page from a test counts as a touch.
    let touched = false;
    for (const touch of ["pointerdown", "keydown"])
      window.addEventListener(touch, () => (touched = true), true);
    const { AudioContext, AudioBufferSourceNode } = window;
    window.AudioContext = class extends AudioContext {
      constructor(options?: AudioContextOptions) {
        super(options);
        counts.contexts++;
        if (!touched) void this.suspend();
      }
      resume() {
        return touched ? super.resume() : Promise.resolve();
      }
    };
    window.AudioBufferSourceNode = class extends AudioBufferSourceNode {
      constructor(context: BaseAudioContext, options?: AudioBufferSourceOptions) {
        super(context, options);
        if (!(context instanceof AudioContext)) return;
        counts.sounds++;
        // Nothing else that is played is this short.
        if ((options?.buffer?.duration ?? 9) < 0.7) counts.strokes++;
      }
    };
  });
  return () =>
    page.evaluate(
      () =>
        (window as unknown as { counts: Record<"contexts" | "sounds" | "strokes", number> }).counts,
    );
}

test("a silenced page asks for one touch, and is heard from the start", async ({ page }, info) => {
  const counts = await listen(page);
  await page.goto("/en");
  const doorstep = button(page, "Come sit a while");
  await expect(doorstep).toBeVisible({ timeout: 15_000 });
  await expect(page.locator(".quiet-links")).toBeHidden();
  await page.waitForTimeout(2500);
  // It waits, and nothing but wind and crickets is ready behind it.
  await expect(doorstep).toBeVisible();
  expect((await counts()).sounds).toBeLessThan(5);

  // Anywhere will do, and so will the keyboard.
  if (info.project.name === "phone") await page.touchscreen.tap(40, 90);
  else await page.keyboard.press("Enter");
  await expect(page.locator("[data-opening=playing]")).toBeVisible();
  await expect(doorstep).toHaveCount(0);
  await expect.poll(async () => (await counts()).sounds).toBeGreaterThan(12);
  await expect(page.locator("[data-opening]")).toHaveCount(0, { timeout: 15_000 });
  expect((await counts()).contexts).toBe(1);
  await dots(page).click();
  await expect(button(page, "Turn sound off")).toBeVisible();
});

test("a page that may play by itself asks for nothing", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("[data-opening=playing]")).toBeVisible({ timeout: 15_000 });
  await expect(page.locator(".doorstep")).toHaveCount(0);
});

test("without any sound the opening still plays", async ({ page }) => {
  await page.addInitScript(() => {
    window.AudioContext = class {
      constructor() {
        throw new Error("Not allowed");
      }
    } as unknown as typeof AudioContext;
  });
  await page.goto("/en");
  await expect(page.locator("[data-opening=playing]")).toBeVisible({ timeout: 15_000 });
});

test("sound answers a key, and can be turned off", async ({ page }) => {
  const counts = await listen(page);
  await arrive(page);
  // A busy computer takes a moment to make its sounds.
  await expect(async () => {
    const { sounds } = await counts();
    await letter(page).press("a");
    expect((await counts()).sounds).toBeGreaterThan(sounds);
  }).toPass({ timeout: 20_000 });

  await dots(page).click();
  await button(page, "Turn sound off").click();
  await expect(button(page, "Turn sound on")).toBeVisible();
  await dots(page).click();
  await page.waitForTimeout(2000);
  const before = await counts();
  await letter(page).pressSequentially("Quiet", { delay: 80 });
  await page.waitForTimeout(1000);
  expect(await counts()).toEqual(before);

  await dots(page).click();
  await button(page, "Turn sound on").click();
  await expect(button(page, "Turn sound off")).toBeVisible();
  expect((await counts()).contexts).toBe(1);
});

test("letters, spaces, new lines and rubbing out are each heard once", async ({ page }) => {
  const counts = await listen(page);
  await arrive(page);
  await expect(async () => {
    await letter(page).press("a");
    expect((await counts()).strokes).toBeGreaterThan(0);
  }).toPass({ timeout: 20_000 });
  for (const key of ["b", "Space", "Enter", "Backspace"]) {
    await page.waitForTimeout(250);
    const { strokes } = await counts();
    await letter(page).press(key);
    await expect.poll(async () => (await counts()).strokes).toBe(strokes + 1);
  }
});

test("the pencil is heard even where workers are not allowed", async ({ page }) => {
  await page.addInitScript(() => {
    window.Worker = class {
      constructor() {
        throw new Error("Not allowed");
      }
    } as unknown as typeof Worker;
  });
  const counts = await listen(page);
  await arrive(page);
  await expect(async () => {
    await letter(page).press("a");
    expect((await counts()).strokes).toBeGreaterThan(0);
  }).toPass({ timeout: 20_000 });
});

test("with reduced motion nothing asks, and a first press starts the sound", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await listen(page);
  await arrive(page);
  await expect(page.locator(".doorstep")).toHaveCount(0);
  await dots(page).click();
  await expect(button(page, "Turn sound off")).toBeVisible();
});

test("the page goes quiet while someone writes", async ({ page }) => {
  await arrive(page);
  const links = page.getByRole("navigation").filter({ hasText: "Privacy" });
  await letter(page).pressSequentially("Fictional");
  await expect(links).toHaveCSS("opacity", "0");
  await expect(links).toHaveCSS("opacity", "1");
});

test("an empty page asks something else after a while", async ({ page }) => {
  await page.clock.install();
  await page.goto("/en");
  await expect(page.getByText("How was your day?")).toBeVisible();
  await pastOpening(page);
  await page.clock.fastForward(12_100);
  await page.clock.fastForward(1_500);
  await expect(page.getByText("Has it been a long day?")).toBeVisible();
});

test("reduced motion keeps the page still", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en");
  await expect(page.getByText("How was your day?")).toBeVisible();
  const running = await page.evaluate(
    () => document.getAnimations().filter((a) => a.playState === "running").length,
  );
  expect(running).toBe(0);
});

test("reduced motion fades instead of flowing", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await write(page);
  await release(page);
  await expect(page.getByTestId("fading-letter")).toBeVisible();
  await expect(closing(page)).toBeVisible();
});

test("without any canvas the letter still goes", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await write(page);
  await release(page);
  await expect(letter(page)).toHaveCount(0);
  await expect(closing(page)).toBeVisible();
});

test("the friends sit below the letter and are drawn", async ({ page }) => {
  await arrive(page);
  await expect.poll(() => inkOnScene(page, 0.5)).toBeGreaterThan(2000);
  // A speck of dust in the light may pass, but nothing stands there.
  expect(await inkOnScene(page, 0.1, 0.25)).toBeLessThan(200);
});

test("the words turn into birds and fly away", async ({ page }) => {
  await arrive(page);
  await expect.poll(() => inkOnScene(page, 0.5)).toBeGreaterThan(2000);
  await letter(page).fill(LETTER);
  await release(page);
  await page.waitForTimeout(700);
  expect(await inkOnScene(page, 0.1, 0.35)).toBeGreaterThan(200);
  await expect(page.getByTestId("fading-letter").locator("canvas")).toHaveCount(0);
  await page.waitForTimeout(2000);
  await expect(closing(page)).toHaveCount(0);
  // The words are gone from where they were, and the birds are above.
  await expect.poll(() => inkOnScene(page, 0.25, 0.35)).toBeLessThan(100);
  await expect(closing(page)).toBeVisible({ timeout: 10_000 });
});

test("a letter that outgrows the page is written smaller and fades at the top", async ({ page }) => {
  await write(page, "Short.");
  const size = () =>
    letter(page).evaluate((field) => parseFloat(getComputedStyle(field).fontSize));
  const usual = await size();
  await letter(page).fill("The rain had just stopped. ".repeat(60));
  await expect.poll(size).toBeLessThan(usual);
  await expect
    .poll(() =>
      letter(page).evaluate((field) => parseFloat(field.style.getPropertyValue("--fade-top"))),
    )
    .toBeGreaterThan(80);
  await letter(page).fill("Short.");
  await expect.poll(size).toBe(usual);
});

test("the words that leave sit where they were written", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await write(page, "One.\n\nThree is a longer line.");
  await button(page, "Hold to let go").click();
  await page.waitForTimeout(A_MOMENT);
  const field = await letter(page).evaluate((element) => {
    const box = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return {
      middle: box.left + box.width / 2,
      top: box.top + parseFloat(style.paddingTop),
      line: parseFloat(style.lineHeight),
    };
  });
  await button(page, "Press again to let go").click();
  const rows = await page
    .getByTestId("fading-letter")
    .locator("canvas")
    .evaluate((element: HTMLCanvasElement) => {
      const { width, height } = element;
      const { data } = element.getContext("2d")!.getImageData(0, 0, width, height);
      const ratio = Math.min(devicePixelRatio, 2);
      const box = element.getBoundingClientRect();
      const inked: { y: number; left: number; right: number }[] = [];
      for (let y = 0; y < height; y++) {
        let left = -1;
        let right = -1;
        for (let x = 0; x < width; x++)
          if (data[(y * width + x) * 4 + 3] > 40) {
            if (left < 0) left = x;
            right = x;
          }
        if (left >= 0)
          inked.push({
            y: box.top + y / ratio,
            left: box.left + left / ratio,
            right: box.left + right / ratio,
          });
      }
      return inked;
    });
  const spans = [0, 1, 2].map((line) => {
    const inside = rows.filter(
      ({ y }) =>
        y > field.top + line * field.line && y < field.top + (line + 1) * field.line,
    );
    return {
      left: Math.min(...inside.map((row) => row.left)),
      right: Math.max(...inside.map((row) => row.right)),
      count: inside.length,
    };
  });
  expect(spans[1].count).toBe(0);
  for (const { left, right } of [spans[0], spans[2]])
    expect(Math.abs((left + right) / 2 - field.middle)).toBeLessThan(5);
  expect(spans[2].right - spans[2].left).toBeGreaterThan(
    (spans[0].right - spans[0].left) * 2,
  );
});

test("the keyboard alone can finish the journey", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "No hardware keyboard");
  await arrive(page);
  await expect(letter(page)).toBeFocused();
  await page.keyboard.type("Fictional");
  await page.keyboard.press("Tab");
  await expect(button(page, "Hold to let go")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(button(page, "Press again to let go")).toBeFocused();
  await page.waitForTimeout(A_MOMENT);
  await page.keyboard.press("Enter");
  await expect(closing(page)).toBeFocused({ timeout: 12_000 });
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(letter(page)).toBeFocused();
});

test("the letter is never sent, stored, logged or put in the URL", async ({
  page,
  context,
}) => {
  const seen: string[] = [];
  page.on("request", (request) =>
    seen.push(request.url(), request.postData() ?? ""),
  );
  page.on("console", (message) => seen.push(message.text()));

  const inspect = async () => {
    seen.push(page.url(), await page.title());
    const stored = await page.evaluate(async () => ({
      local: { ...localStorage },
      session: { ...sessionStorage },
      databases: await indexedDB.databases(),
      caches: await caches.keys(),
    }));
    expect(stored).toEqual({ local: {}, session: {}, databases: [], caches: [] });
    expect(await context.cookies()).toEqual([]);
  };

  await write(page);
  await inspect();
  await release(page);
  await inspect();
  expect(await page.content()).not.toContain("Fictional");
  await expect(closing(page)).toBeVisible({ timeout: 12_000 });
  await inspect();

  const everything = decodeURIComponent(seen.join("\n").replace(/%(?![0-9A-F]{2})/gi, ""));
  for (const marker of MARKERS) expect(everything).not.toContain(marker);
  const origins = new Set(
    seen.filter((entry) => entry.startsWith("http")).map((url) => new URL(url).origin),
  );
  expect([...origins]).toEqual(["http://127.0.0.1:4173"]);
});

test("moving between pages finds every file it asks for", async ({ page }) => {
  const missing: string[] = [];
  page.on("response", (response) => {
    if (response.status() >= 400) missing.push(response.url());
  });
  await page.goto("/en");
  await page.goto("/en/privacy");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "What happens to your letter",
  );
  await page.getByRole("link", { name: "ไทย" }).click();
  await expect(page.getByRole("link", { name: "1323" })).toBeVisible();
  await page.getByRole("link", { name: "กลับไปหน้าเขียน" }).click();
  await expect(page.locator(".page")).toBeVisible();
  await pastOpening(page);
  await expect(page.getByLabel("เขียนตรงนี้")).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(missing).toEqual([]);
});

test("the browser blocks requests to other sites", async ({ page }) => {
  await page.goto("/en");
  const outcome = await page.evaluate(() =>
    fetch("https://example.com/").then(() => "sent", () => "blocked"),
  );
  expect(outcome).toBe("blocked");
});

test("no page scrolls sideways at any width", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "Widths are set here");
  const fits = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    );
  for (const width of [320, 375, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 780 });
    for (const path of ["/missing", "/en", "/th", "/en/privacy", "/th/privacy"]) {
      await page.goto(path);
      expect(await fits(), `${path} at ${width}`).toBe(true);
    }
    await arrive(page, "/th");
    await page.getByLabel("เขียนตรงนี้").fill("ยาว".repeat(300) + "x".repeat(300));
    await button(page, "กดค้างไว้เพื่อปล่อยไป").click();
    expect(await fits(), `asking at ${width}`).toBe(true);
    page.once("dialog", (dialog) => dialog.accept());
  }
});

for (const [locale, path] of [["th-TH", "/th"], ["en-GB", "/en"], ["fr-FR", "/en"]]) {
  test(`the front door sends ${locale} to ${path}`, async ({ browser }) => {
    const context = await browser.newContext({ locale });
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:4173/");
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await context.close();
  });
}

/* --- The opening, and the hours of the day ------------------------------- */

const question = (page: Page) => page.getByText("How was your day?");
const wordmark = (page: Page) => page.locator(".wordmark");
const isNight = (page: Page) => page.locator("html[data-night]");

for (const [name, hour] of [["day", 10], ["night", 21]] as const)
  test.describe(`by ${name}`, () => {
    test.use({ hour });

    test(`the opening brings the name by ${name}, and then the rest`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto("/en");
      await expect(page.locator("[data-opening=playing]")).toBeVisible();
      await expect(page.locator(".quiet-links")).toHaveCSS("visibility", "hidden");
      await expect(page.locator("[data-opening]")).toHaveCount(0, { timeout: 15_000 });
      await expect(wordmark(page)).toHaveCSS("transform", "none");
      await expect(wordmark(page)).toHaveCSS("mask-image", "none");
      await expect(dots(page)).toBeVisible();
      expect(errors).toEqual([]);
    });

    test(`the whole journey works by ${name}`, async ({ page }) => {
      await arrive(page);
      await expect(isNight(page)).toHaveCount(name === "night" ? 1 : 0);
      await letter(page).fill(LETTER);
      await release(page);
      await expect(closing(page)).toBeVisible({ timeout: 12_000 });
      await button(page, "Write another letter").click();
      await expect(letter(page)).toHaveValue("");
    });

    test(`words can be read by ${name}`, async ({ page }) => {
      await arrive(page);
      await openPrivacy(page);
      const contrasts = await page.evaluate(() => {
        const context = document.createElement("canvas").getContext("2d")!;
        const light = (color: string) => {
          context.fillStyle = color;
          context.fillRect(0, 0, 1, 1);
          const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].map((value) => {
            const share = value / 255;
            return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const paper = getComputedStyle(document.documentElement).backgroundColor;
        const behind = (selector: string) =>
          getComputedStyle(document.querySelector(selector)!).backgroundColor;
        return [
          [".letter-text", paper],
          [".invitation", paper],
          [".aside", paper],
          [".dots", paper],
          [".popover a", behind(".popover")],
          [".popup-body", behind(".popup")],
          [".popup-close", behind(".popup-close")],
        ].map(([selector, background]) => {
          const { color } = getComputedStyle(document.querySelector(selector)!);
          const [low, high] = [light(color), light(background)].sort((a, b) => a - b);
          return { selector, contrast: (high + 0.05) / (low + 0.05) };
        });
      });
      for (const { selector, contrast } of contrasts)
        expect(contrast, selector).toBeGreaterThan(4.5);
    });
  });

test("nothing can be written until the opening is over", async ({ page }, info) => {
  await page.goto("/en");
  await expect(page.locator("[data-opening=playing]")).toBeVisible();
  await expect(letter(page)).toBeHidden();
  const { width, height } = page.viewportSize()!;
  await page.mouse.click(width / 2, height * 0.3);
  await page.keyboard.type("Fictional");
  await page.waitForTimeout(1500);
  await expect(page.locator("[data-opening=playing]")).toBeVisible();
  expect(await page.locator("textarea").inputValue()).toBe("");

  await expect(page.locator("[data-opening]")).toHaveCount(0, { timeout: 15_000 });
  await expect(letter(page)).toHaveValue("");
  if (info.project.name === "phone") await letter(page).tap();
  await expect(letter(page)).toBeFocused();
  await page.keyboard.type("Fictional");
  await expect(letter(page)).toHaveValue("Fictional");
});

test("nothing offers to skip, before or after letting go", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("[data-opening=playing]")).toBeVisible();
  await expect(page.getByRole("button", { name: /skip/i })).toHaveCount(0);
  await page.mouse.click(20, 200);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(1500);
  await expect(page.locator("[data-opening=playing]")).toBeVisible();
  await pastOpening(page);
  await letter(page).fill(LETTER);
  await release(page);
  await page.waitForTimeout(1500);
  await expect(page.getByRole("button", { name: /skip/i })).toHaveCount(0);
});

test("the opening plays once, not again in the other language", async ({ page }) => {
  await arrive(page);
  await dots(page).click();
  await languages(page).click();
  await box(page).getByRole("link", { name: "ไทย" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "th");
  await expect(page.locator("[data-opening]")).toHaveCount(0);
  await expect(page.getByText("วันนี้เป็นไงบ้าง")).toBeVisible();
});

test("reduced motion has no opening, by day or by night", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en");
  await expect(page.locator("[data-opening]")).toHaveCount(0);
  await expect(question(page)).toBeVisible();
  await setHour(page, 21);
  await expect(isNight(page)).toHaveCount(1);
  await expect.poll(() => inkOnScene(page, 0.5)).toBeGreaterThan(2000);
});

test("it gets dark at half past six while the letter stays", async ({ page }) => {
  await write(page);
  const paper = () =>
    page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
  expect(await paper()).toBe("rgb(255, 255, 255)");
  await setHour(page, 18);
  await expect(isNight(page)).toHaveCount(0);
  await setHour(page, 19);
  await expect.poll(paper).toBe("rgb(38, 45, 74)");
  await expect(letter(page)).toHaveValue(LETTER);
  await setHour(page, 6);
  await expect.poll(paper).toBe("rgb(255, 255, 255)");
  await expect(letter(page)).toHaveValue(LETTER);
});

test.describe("at night", () => {
  test.use({ hour: 23 });

  test("no page starts out white", async ({ page }) => {
    // Without its other scripts, only what runs before the first paint is left.
    await page.route("**/*.js", (route) => route.abort());
    for (const path of ["/en", "/th/privacy"]) {
      await page.goto(path);
      await expect(page.locator("html")).toHaveCSS("background-color", "rgb(38, 45, 74)");
    }
  });

  test("it stays dark in the other language", async ({ page }) => {
    await arrive(page);
    await dots(page).click();
    await languages(page).click();
    await box(page).getByRole("link", { name: "ไทย" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "th");
    await expect(page.locator("html")).toHaveCSS("background-color", "rgb(38, 45, 74)");
  });
});

test("the paper, the friends and the cat answer a touch", async ({ page }) => {
  await arrive(page);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const bench = (await page.locator(".bench").boundingBox())!;
  const middle = bench.x + bench.width / 2;
  const scale = Math.min(1.5, bench.height / 172);
  // The cat, both friends, then empty paper beside the words.
  for (const [x, y] of [[156, 0.75], [-3, 0.4], [59, 0.4]])
    await page.mouse.click(middle + x * scale, bench.y + bench.height * y);
  const spot = { x: 24, y: bench.y + bench.height + 60 };
  const inkThere = () =>
    page.getByTestId("scene").evaluate((canvas: HTMLCanvasElement, { x, y }) => {
      const ratio = canvas.width / canvas.clientWidth;
      const side = Math.round(30 * ratio);
      const { data } = canvas
        .getContext("2d")!
        .getImageData((x - 15) * ratio, (y - 15) * ratio, side, side);
      return data.filter((value, i) => i % 4 === 3 && value > 90).length;
    }, spot);
  expect(await inkThere()).toBe(0);
  await page.mouse.click(spot.x, spot.y);
  await expect.poll(inkThere).toBeGreaterThan(20);
  await expect(letter(page)).toHaveValue("");
  expect(errors).toEqual([]);
});

for (const [luck, words] of [
  [0, "จะบ่นก็ได้นะ"],
  [0.5, "ไม่ต้องเริ่มจากต้นเรื่องก็ได้"],
  [0.99, "ยังไม่อยากเขียน นั่งเฉยๆ ก่อนก็ได้"],
] as const)
  test(`a visit can start with "${words}"`, async ({ page }) => {
    await page.addInitScript((luck) => {
      Math.random = () => luck;
    }, luck);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/th");
    await expect(page.locator(".aside")).toHaveText(words);
    await expect(page.locator(".aside")).toHaveCSS("opacity", "1");
  });

test("the next letter has other words under the drawing", async ({ page }) => {
  await arrive(page);
  const first = await page.locator(".aside").textContent();
  await letter(page).fill(LETTER);
  await release(page);
  await button(page, "Write another letter").click({ timeout: 15_000 });
  await expect(page.locator(".aside")).toBeVisible();
  await expect(page.locator(".aside")).not.toHaveText(first!);
});

/* --- What search engines and shared links see ---------------------------- */

const PAGES = ["/th", "/en", "/th/privacy", "/en/privacy"];
const pathOf = (url: string | null) => new URL(url!).pathname;

test.describe("search", () => {
  test.beforeEach(({}, info) => {
    test.skip(info.project.name === "phone", "Nothing here depends on the screen");
  });

  for (const path of PAGES)
    test(`${path} describes itself`, async ({ page, request }) => {
      await page.goto(path);
      const [, lang, ...rest] = path.split("/");
      const after = rest.map((part) => `/${part}`).join("");
      const content = (name: string) =>
        page.locator(`meta[name="${name}"], meta[property="${name}"]`).getAttribute("content");

      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect(page.locator("h1")).toHaveCount(1);
      expect((await page.title()).length).toBeLessThanOrEqual(60);
      expect((await content("description"))!.length).toBeGreaterThan(60);
      expect(await content("og:title")).toBe(await page.title());
      expect(await content("og:description")).toBe(await content("description"));
      expect(await content("robots")).not.toContain("noindex");
      expect(pathOf(await content("og:url"))).toBe(path);

      const canonical = page.locator('link[rel="canonical"]');
      expect(pathOf(await canonical.getAttribute("href"))).toBe(path);
      for (const other of ["th", "en"]) {
        const link = page.locator(`link[rel="alternate"][hreflang="${other}"]`);
        expect(pathOf(await link.getAttribute("href"))).toBe(`/${other}${after}`);
      }

      const image = await request.get(pathOf(await content("og:image")));
      expect(image.headers()["content-type"]).toBe("image/jpeg");
      expect((await image.body()).length).toBeLessThan(300_000);
    });

  test("titles and descriptions are not repeated", async ({ page }) => {
    const seen = new Set<string>();
    for (const path of PAGES) {
      await page.goto(path);
      seen.add(await page.title());
      seen.add((await page.locator('meta[name="description"]').getAttribute("content"))!);
    }
    expect(seen.size).toBe(PAGES.length * 2);
  });

  test("the sitemap, robots.txt and llms.txt lead to real pages", async ({ request }) => {
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Allow: /");
    expect(pathOf(robots.match(/Sitemap: (\S+)/)![1])).toBe("/sitemap.xml");

    const sitemap = await (await request.get("/sitemap.xml")).text();
    const listed = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => pathOf(url));
    expect(listed.sort()).toEqual([...PAGES].sort());

    const llms = await request.get("/llms.txt");
    expect(llms.headers()["content-type"]).toBe("text/plain; charset=utf-8");
    const text = await llms.text();
    expect(text).toMatch(/^# Rest a While/);
    const linked = [...text.matchAll(/\]\((\S+?)\)/g)].map(([, url]) => pathOf(url));
    expect(linked.sort()).toEqual([...PAGES].sort());

    for (const path of PAGES) {
      const answer = await request.get(path, { maxRedirects: 0 });
      expect(answer.status(), path).toBe(200);
    }
  });

  test("structured data names the site in both languages", async ({ page }) => {
    await page.goto("/th");
    const text = await page.locator('script[type="application/ld+json"]').textContent();
    const [site, app] = JSON.parse(text!)["@graph"];
    expect(site).toMatchObject({ "@type": "WebSite", name: "พักใจกัน", alternateName: ["rest a while"] });
    expect(pathOf(site.url)).toBe("/");
    expect(app).toMatchObject({ "@type": "WebApplication", inLanguage: "th" });
  });

  for (const [path, lang, words, home] of [
    ["/th/nothing", "th", "มีแค่แมวตัวเดียว", "กลับไปพักใจกัน"],
    ["/en/nothing", "en", "Just the cat.", "Go back and rest a while"],
    // The browser of the tests asks for English.
    ["/nothing", "en", "Just the cat.", "Go back and rest a while"],
  ])
    test(`${path} says that nobody is here, and leads back`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(words);
      const links = page.getByRole("link");
      await expect(links).toHaveCount(1);
      await expect(links).toHaveText(home);
      expect(errors).toEqual([]);
      await links.click();
      await expect(page).toHaveURL(new RegExp(`/${lang}$`));
      await expect(page.locator("textarea")).toHaveCount(1);
    });

  test("a missing page can be read without scripts", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:4173/nothing");
    await expect(page.getByRole("link", { name: "กลับไปพักใจกัน" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Go back and rest a while" })).toBeVisible();
    await context.close();
  });

  test("a missing page is not offered to search engines", async ({ page }) => {
    const answer = await page.goto("/missing");
    expect(answer!.status()).toBe(404);
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  });
});
