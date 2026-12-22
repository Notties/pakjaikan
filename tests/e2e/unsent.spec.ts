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
  await button(page, "Let it go").click();
  await page.waitForTimeout(A_MOMENT);
  await button(page, "Yes, let it go").click();
}

test("the page opens ready to write", async ({ page }, info) => {
  await page.goto("/en/");
  await expect(page.getByText("Dear you,")).toBeVisible();
  await expect(button(page, "Let it go")).toBeDisabled();
  if (info.project.name === "phone") await letter(page).tap();
  await expect(letter(page)).toBeFocused();

  await page.keyboard.type("Fictional");
  await expect(letter(page)).toHaveValue("Fictional");
  await expect(page.getByText("Dear you,")).toBeHidden();
  await expect(button(page, "Let it go")).toBeEnabled();

  await letter(page).fill("");
  await expect(page.getByText("Dear you,")).toBeVisible();
});

test("the whole journey, then another empty letter", async ({ page }) => {
  await write(page);
  await release(page);
  await expect(page.locator("canvas")).toBeVisible();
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
  await button(page, "ปล่อยไป").click();
  await expect(page.getByText("ปล่อยแล้วเอากลับมาไม่ได้")).toBeVisible();
  await page.waitForTimeout(A_MOMENT);
  await button(page, "ปล่อยเลย").click();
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
  await expect(page.getByText("Dear you,")).toBeHidden();
  await expect(button(page, "Let it go")).toBeDisabled();
  await expect(button(page, "Let it go")).toBeEnabled();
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
  await expect(button(page, "Let it go")).toBeEnabled();
  await expect(letter(page)).toHaveValue("Fictional");
});

test("a blank letter cannot be released", async ({ page }) => {
  await write(page, "  \n  ");
  await expect(button(page, "Let it go")).toBeDisabled();
});

test("one press only asks, and the letter can still be edited", async ({ page }) => {
  await write(page);
  const warning = page.getByText("Once it's gone, it can't come back.");

  await button(page, "Let it go").click();
  await expect(warning).toBeVisible();
  await button(page, "Keep writing").click();
  await expect(warning).toHaveCount(0);
  await expect(letter(page)).toBeFocused();

  await button(page, "Let it go").click();
  await letter(page).press("End");
  await expect(warning).toHaveCount(0);
  await expect(letter(page)).toHaveValue(LETTER);

  await button(page, "Let it go").click();
  await page.keyboard.press("Escape");
  await expect(warning).toHaveCount(0);
});

test("a double click asks instead of releasing", async ({ page }) => {
  await write(page);
  await button(page, "Let it go").dblclick();
  await expect(button(page, "Yes, let it go")).toBeVisible();
  await expect(letter(page)).toHaveValue(LETTER);
});

test("a long letter keeps the last line and the button in view", async ({ page }) => {
  await write(page, "The rain had just stopped. ".repeat(150));
  await letter(page).focus();
  await page.keyboard.press("Control+End");
  await page.keyboard.type("Fictional end");
  await expect(button(page, "Let it go")).toBeInViewport({ ratio: 1 });
  const { below, pageScrolls } = await page.evaluate(() => {
    const field = document.querySelector("textarea")!;
    return {
      below: field.scrollHeight - field.clientHeight - field.scrollTop,
      pageScrolls: document.documentElement.scrollHeight > innerHeight,
    };
  });
  // What is left to scroll is only the empty margin under the last line.
  const margin = await letter(page).evaluate((field) =>
    parseFloat(getComputedStyle(field).paddingBottom),
  );
  expect(below).toBeLessThanOrEqual(margin);
  expect(pageScrolls).toBe(false);
});

test("the draft survives a language switch and a look at privacy", async ({ page }) => {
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

test("the sky darkens while writing and keeps a star for each letter", async ({ page }) => {
  await page.goto("/en/");
  const sky = page.locator(".sky");
  const stars = page.getByTestId("letter-star");
  await expect(sky).toHaveAttribute("data-night", "0");
  await letter(page).fill("Fictional. ".repeat(10));
  const partly = Number(await sky.getAttribute("data-night"));
  expect(partly).toBeGreaterThan(0.2);
  expect(partly).toBeLessThan(0.9);

  for (const count of [1, 2]) {
    await letter(page).fill("Fictional");
    await release(page);
    await expect(sky).toHaveAttribute("data-night", "1");
    await button(page, "Skip").click();
    await expect(stars).toHaveCount(count);
    await button(page, "Write another letter").click();
  }
});

test("writing works while the letter is still unfolding", async ({ page }) => {
  await page.goto("/en/");
  await expect(page.locator(".unfolds")).toBeVisible();
  await letter(page).pressSequentially("Fictional");
  await expect(letter(page)).toHaveValue("Fictional");
  await expect(button(page, "Let it go")).toBeEnabled();
});

test("reduced motion keeps the page still", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/");
  await expect(page.getByText("Dear you,")).toBeVisible();
  const running = await page.evaluate(
    () => document.getAnimations().filter((a) => a.playState === "running").length,
  );
  expect(running).toBe(0);
});

test("reduced motion fades instead of dissolving", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await write(page);
  await release(page);
  await expect(page.getByTestId("fading-sheet")).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(closing(page)).toBeVisible();
});

test("without canvas the letter still goes", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await write(page);
  await release(page);
  await expect(page.getByTestId("fading-sheet")).toBeVisible();
  await expect(closing(page)).toBeVisible();
});

test("the marks that dissolve sit where the lines were", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await write(page, "One.\n\nThree is a longer line.");
  const field = await letter(page).evaluate((element) => {
    const box = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return {
      left: box.left + parseFloat(style.paddingLeft),
      top: box.top + parseFloat(style.paddingTop),
      lineHeight: parseFloat(style.lineHeight),
    };
  });
  await release(page);
  const marks = await page.locator(".fading-line").evaluateAll((lines) =>
    lines.map((line) => {
      const { x, y, width, height } = line.getBoundingClientRect();
      return { x, middle: y + height / 2, width };
    }),
  );
  expect(marks).toHaveLength(2);
  expect(marks[1].width).toBeGreaterThan(marks[0].width * 2);
  for (const [index, row] of [0, 2].entries()) {
    expect(Math.abs(marks[index].x - field.left)).toBeLessThan(2);
    const expected = field.top + field.lineHeight * (row + 0.5);
    expect(Math.abs(marks[index].middle - expected)).toBeLessThan(6);
  }
});

test("the keyboard alone can finish the journey", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "No hardware keyboard");
  await page.goto("/en/");
  await expect(letter(page)).toBeFocused();
  await page.keyboard.type("Fictional");
  for (let i = 0; i < 3; i++) await page.keyboard.press("Tab");
  await expect(button(page, "Let it go")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(button(page, "Yes, let it go")).toBeFocused();
  await page.waitForTimeout(A_MOMENT);
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(closing(page)).toBeVisible();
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
    await button(page, "ปล่อยไป").click();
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
