import { expect, test, type Page } from "@playwright/test";

const LETTER = "Fictional words, line one.\nบรรทัดที่สองเป็นเรื่องสมมติ 💌";
const MARKERS = ["Fictional", "สมมติ"];
/** Longer than the pause that tells a second press from a double click. */
const A_MOMENT = 600;

const letter = (page: Page) => page.getByLabel("Your letter");
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const closing = (page: Page) =>
  page.getByRole("heading", { name: "Some things can rest here." });

async function write(page: Page, content = LETTER) {
  await page.goto("/en/");
  await letter(page).fill(content);
}

async function release(page: Page) {
  await button(page, "Hold to let go").click();
  await page.waitForTimeout(A_MOMENT);
  await button(page, "Press again to let go").click();
}

async function pressDown(page: Page) {
  const box = (await button(page, "Hold to let go").boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
}

const withoutWebGL = (page: Page) =>
  page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      ...args: Parameters<typeof getContext>
    ) {
      return args[0] === "webgl2" ? null : getContext.apply(this, args);
    } as typeof getContext;
  });

test("the page opens ready to write", async ({ page }, info) => {
  await page.goto("/en/");
  await expect(page.getByText("What is still on your mind?")).toBeVisible();
  await expect(button(page, "Hold to let go")).toBeDisabled();
  if (info.project.name === "phone") await letter(page).tap();
  await expect(letter(page)).toBeFocused();

  await page.keyboard.type("Fictional");
  await expect(letter(page)).toHaveValue("Fictional");
  await expect(page.getByText("What is still on your mind?")).toBeHidden();
  await expect(button(page, "Hold to let go")).toBeEnabled();

  await letter(page).fill("");
  await expect(page.getByText("What is still on your mind?")).toBeVisible();
});

test("the whole journey, then another empty letter", { tag: "@fog" }, async ({ page }) => {
  await write(page);
  await release(page);
  await expect(letter(page)).toHaveCount(0);
  await expect(closing(page)).toBeFocused({ timeout: 8000 });

  await button(page, "Write another letter").click();
  await expect(letter(page)).toHaveValue("");
  await expect(letter(page)).toBeFocused();
});

test("the journey works in Thai", async ({ page }) => {
  await page.goto("/th/");
  await expect(page.locator("html")).toHaveAttribute("lang", "th");
  await page.getByLabel("จดหมายของคุณ").fill("เรื่องสมมติที่ไม่เคยเล่า");
  await button(page, "กดค้างเพื่อปล่อย").click();
  await expect(page.getByText("ปล่อยแล้วเอากลับมาไม่ได้")).toBeVisible();
  await page.waitForTimeout(A_MOMENT);
  await button(page, "กดอีกครั้งเพื่อปล่อย").click();
  await button(page, "ข้าม").click();
  await expect(
    page.getByRole("heading", { name: "บางเรื่อง วางไว้ตรงนี้ก็ได้" }),
  ).toBeVisible();
  await button(page, "เขียนอีกฉบับ").click();
  await expect(page.getByLabel("จดหมายของคุณ")).toHaveValue("");
});

test("words typed before the page has finished loading are kept", async ({ page }) => {
  await page.route("**/*.js", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    await route.continue();
  });
  await page.goto("/en/", { waitUntil: "commit" });
  await letter(page).pressSequentially("Fictional");
  await expect(page.getByText("What is still on your mind?")).toBeHidden();
  await expect(button(page, "Hold to let go")).toBeDisabled();
  await expect(button(page, "Hold to let go")).toBeEnabled();
  await expect(letter(page)).toHaveValue("Fictional");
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
  await page.goto("/en/");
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

test("the draft survives a language switch and a look at privacy", { tag: "@fog" }, async ({ page }) => {
  await write(page);
  await page.getByRole("link", { name: "Privacy" }).click();
  await page.getByRole("link", { name: "Back to Unsent" }).click();
  await expect(letter(page)).toHaveValue(LETTER);

  await page.getByRole("link", { name: "ไทย" }).click();
  await expect(page.getByLabel("จดหมายของคุณ")).toHaveValue(LETTER);
  await expect(page.locator("html")).toHaveAttribute("lang", "th");
  await expect(page).toHaveTitle(/คำที่ไม่เคยได้พูด/);
});

for (const place of ["the letter", "the privacy page"]) {
  test(`refreshing ${place} warns before losing a draft`, async ({ page }) => {
    await write(page);
    if (place === "the privacy page") {
      await page.getByRole("link", { name: "Privacy" }).click();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        "What happens to your letter",
      );
    }
    const warned = page.waitForEvent("dialog");
    const reload = page.reload();
    const dialog = await warned;
    expect(dialog.type()).toBe("beforeunload");
    await dialog.accept();
    await reload;
    await page.goto("/en/");
    await expect(letter(page)).toHaveValue("");
  });
}

test("holding the button lets go, and lifting early does not", { tag: "@fog" }, async ({ page }) => {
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
  await expect(letter(page)).toHaveCount(0);
  await page.mouse.up();
  await expect(closing(page)).toBeVisible({ timeout: 8000 });
});

test("the page goes quiet while someone writes", async ({ page }) => {
  await page.goto("/en/");
  const support = page.getByRole("navigation").filter({ hasText: "Privacy" });
  await letter(page).pressSequentially("Fictional");
  await expect(support).toHaveCSS("opacity", "0");
  await expect(support).toHaveCSS("opacity", "1");
});

test("an empty page asks something else after a while", async ({ page }) => {
  await page.clock.install();
  await page.goto("/en/");
  await expect(page.getByText("What is still on your mind?")).toBeVisible();
  await page.clock.runFor(11_000);
  await expect(page.getByText("To someone you no longer talk to")).toBeVisible();
});

test("the wind is off until someone turns it on", async ({ page }) => {
  await page.addInitScript(() => {
    const Real = window.AudioContext;
    const seen = window as unknown as { sounds: number };
    seen.sounds = 0;
    window.AudioContext = class extends Real {
      constructor() {
        super();
        seen.sounds++;
      }
    };
  });
  const sounds = () =>
    page.evaluate(() => (window as unknown as { sounds: number }).sounds);
  const wind = button(page, "Wind sound");
  await write(page);
  await expect(wind).toHaveAttribute("aria-pressed", "false");
  expect(await sounds()).toBe(0);

  await wind.click();
  await expect(wind).toHaveAttribute("aria-pressed", "true");
  expect(await sounds()).toBe(1);
  await page.getByRole("link", { name: "Privacy" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "What happens to your letter",
  );
  await expect(wind).toHaveAttribute("aria-pressed", "true");
  await wind.click();
  await expect(wind).toHaveAttribute("aria-pressed", "false");
});

test("writing works while the fog is still opening", async ({ page }) => {
  await page.goto("/en/");
  await letter(page).pressSequentially("Fictional");
  await expect(letter(page)).toHaveValue("Fictional");
  await expect(button(page, "Hold to let go")).toBeEnabled();
});

test("reduced motion keeps the page still", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/");
  await expect(page.getByText("What is still on your mind?")).toBeVisible();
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

test("without WebGL the letter still goes", async ({ page }) => {
  await withoutWebGL(page);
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

test("the words flow away in the fog", { tag: "@fog" }, async ({ page }, info) => {
  test.skip(info.project.name !== "fog", "Needs the graphics card");
  await page.goto("/en/");
  const canvas = page.getByTestId("fog").locator("canvas");
  test.skip(!(await canvas.isVisible()), "No graphics card on this computer");
  await letter(page).fill(LETTER);
  await release(page);
  await expect(page.getByTestId("fading-letter")).toHaveCount(0);
  await page.waitForTimeout(2500);
  await expect(closing(page)).toHaveCount(0);
  await expect(closing(page)).toBeVisible({ timeout: 4000 });
});

test("losing the graphics card does not hold the letter back", { tag: "@fog" }, async ({ page }, info) => {
  test.skip(info.project.name !== "fog", "Needs the graphics card");
  await page.goto("/en/");
  const canvas = page.getByTestId("fog").locator("canvas");
  test.skip(!(await canvas.isVisible()), "No graphics card on this computer");
  await letter(page).fill(LETTER);
  await release(page);
  await canvas.evaluate((element: HTMLCanvasElement) =>
    element.getContext("webgl2")!.getExtension("WEBGL_lose_context")!.loseContext(),
  );
  await expect(closing(page)).toBeVisible({ timeout: 2000 });
  await expect(canvas).toHaveCount(0);
});

test("the words that leave sit where they were written", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await write(page, "One.\n\nThree is a longer line.");
  // Asking makes room for a second button, which moves the letter up a little.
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
          inked.push({ y: y / ratio, left: left / ratio, right: right / ratio });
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
  await page.goto("/en/");
  await expect(letter(page)).toBeFocused();
  await page.keyboard.type("Fictional");
  await page.keyboard.press("Tab");
  await expect(button(page, "Hold to let go")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(button(page, "Press again to let go")).toBeFocused();
  await page.waitForTimeout(A_MOMENT);
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(closing(page)).toBeVisible({ timeout: 2000 });
});

test("the letter is never sent, stored, logged or put in the URL", { tag: "@fog" }, async ({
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
  await expect(closing(page)).toBeVisible({ timeout: 8000 });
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
  await page.goto("/en/");
  await page.getByRole("link", { name: "Privacy" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "What happens to your letter",
  );
  await page.getByRole("link", { name: "ไทย" }).click();
  await expect(page.getByRole("link", { name: "1323" })).toBeVisible();
  await page.getByRole("link", { name: "กลับไปที่ Unsent" }).click();
  await expect(page.getByLabel("จดหมายของคุณ")).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(missing).toEqual([]);
});

test("the browser blocks requests to other sites", async ({ page }) => {
  await page.goto("/en/");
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
    for (const path of ["/", "/en/", "/th/", "/en/privacy/", "/th/privacy/"]) {
      await page.goto(path);
      expect(await fits(), `${path} at ${width}`).toBe(true);
    }
    await page.goto("/th/");
    await page.getByLabel("จดหมายของคุณ").fill("ยาว".repeat(300) + "x".repeat(300));
    await button(page, "กดค้างเพื่อปล่อย").click();
    expect(await fits(), `asking at ${width}`).toBe(true);
    page.once("dialog", (dialog) => dialog.accept());
  }
});

for (const [locale, path] of [["th-TH", "/th/"], ["en-GB", "/en/"], ["fr-FR", "/en/"]]) {
  test(`the front door sends ${locale} to ${path}`, async ({ browser }) => {
    const context = await browser.newContext({ locale });
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:4173/");
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await context.close();
  });
}
