import { expect, test, type Page } from "@playwright/test";

const LETTER = "Fictional words, line one.\nบรรทัดที่สองเป็นเรื่องสมมติ 💌";
const MARKERS = ["Fictional", "สมมติ", "Test Person"];

async function write(page: Page, content = LETTER) {
  await page.goto("/en/");
  await page.getByRole("button", { name: "Begin writing" }).click();
  await page.getByLabel("Who is it for? (optional)").fill("Test Person");
  await page.getByLabel("Your letter").fill(content);
}

async function writeAndRelease(page: Page) {
  await write(page);
  await page.getByRole("button", { name: "Read it over" }).click();
  await page.getByRole("button", { name: "Let it go" }).click();
}

const closing = (page: Page) =>
  page.getByRole("heading", { name: "Some things can rest here." });

test("the whole journey, then another empty letter", async ({ page }) => {
  await writeAndRelease(page);
  await expect(page.locator("canvas")).toBeVisible();
  await expect(page.getByText("Fictional words")).toHaveCount(0);
  await expect(closing(page)).toBeFocused({ timeout: 8000 });

  await page.getByRole("button", { name: "Write another letter" }).click();
  await expect(page.getByLabel("Your letter")).toHaveValue("");
  await expect(page.getByLabel("Who is it for? (optional)")).toHaveValue("");
});

test("a tap before the page has finished loading still counts", async ({ page }) => {
  await page.route("**/*.js", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    await route.continue();
  });
  await page.goto("/en/", { waitUntil: "commit" });
  await page.getByRole("button", { name: "Begin writing" }).click();
  await expect(page.getByLabel("Your letter")).toHaveCount(0);
  await expect(page.getByLabel("Your letter")).toBeVisible();
  await page.getByRole("button", { name: "Back" }).click();
  await page.waitForTimeout(800);
  await expect(page.getByRole("button", { name: "Begin writing" })).toBeVisible();
});

test("the journey works in Thai", async ({ page }) => {
  await page.goto("/th/");
  await expect(page.locator("html")).toHaveAttribute("lang", "th");
  await page.getByRole("button", { name: "เริ่มเขียน" }).click();
  await page.getByLabel("ข้อความในจดหมาย").fill("เรื่องสมมติที่ไม่เคยเล่า");
  await page.getByRole("button", { name: "อ่านทวนอีกครั้ง" }).click();
  await page.getByRole("button", { name: "ปล่อยไป" }).click();
  await page.getByRole("button", { name: "ข้าม" }).click();
  await expect(
    page.getByRole("heading", { name: "บางเรื่อง วางไว้ตรงนี้ก็ได้" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "กลับหน้าแรก" }).click();
  await expect(page.getByRole("button", { name: "เริ่มเขียน" })).toBeVisible();
});

test("a blank letter cannot continue", async ({ page }) => {
  await write(page, "  \n  ");
  await expect(page.getByRole("button", { name: "Read it over" })).toBeDisabled();
});

test("reading it over keeps the draft and its line breaks", async ({ page }) => {
  await write(page);
  await page.getByRole("button", { name: "Read it over" }).click();
  await expect(page.locator("p.letter-text")).toHaveText(LETTER, {
    useInnerText: true,
  });
  await page.getByRole("button", { name: "Keep writing" }).click();
  await expect(page.getByLabel("Your letter")).toHaveValue(LETTER);
});

test("the line being written is never covered in a long letter", async ({ page }) => {
  await write(page, "The rain had just stopped. ".repeat(150));
  await page.getByLabel("Your letter").focus();
  await page.keyboard.press("Control+End");
  await page.keyboard.type("Fictional end");
  const gap = await page.evaluate(() => {
    const box = (selector: string) =>
      document.querySelector(selector)!.getBoundingClientRect();
    return {
      aboveBar: box(".actions").top - box("textarea").bottom,
      aboveEdge: innerHeight - box("textarea").bottom,
    };
  });
  expect(gap.aboveBar).toBeGreaterThanOrEqual(0);
  expect(gap.aboveEdge).toBeGreaterThanOrEqual(0);
});

test("switching language keeps the draft", async ({ page }) => {
  await write(page);
  await page.getByRole("link", { name: "ไทย" }).click();
  await expect(page.getByLabel("ข้อความในจดหมาย")).toHaveValue(LETTER);
  await expect(page.locator("html")).toHaveAttribute("lang", "th");
  await expect(page).toHaveTitle(/คำที่ไม่เคยได้พูด/);
});

test("leaving a draft asks first", async ({ page }) => {
  await write(page);
  await page.getByRole("button", { name: "Back" }).click();
  const dialog = page.getByRole("dialog", { name: "Leave this letter?" });
  await dialog.getByRole("button", { name: "Keep writing" }).click();
  await expect(page.getByLabel("Your letter")).toHaveValue(LETTER);

  await page.getByRole("button", { name: "Back" }).click();
  await dialog.getByRole("button", { name: "Clear and leave" }).click();
  await page.getByRole("button", { name: "Begin writing" }).click();
  await expect(page.getByLabel("Your letter")).toHaveValue("");
});

test("refreshing a draft warns first", async ({ page }) => {
  await write(page);
  const warned = page.waitForEvent("dialog");
  const reload = page.reload();
  const dialog = await warned;
  expect(dialog.type()).toBe("beforeunload");
  await dialog.accept();
  await reload;
  await expect(page.getByRole("button", { name: "Begin writing" })).toBeVisible();
});

test("a double click on Let it go does not skip the release", async ({ page }) => {
  await write(page);
  await page.getByRole("button", { name: "Read it over" }).click();
  await page.getByRole("button", { name: "Let it go" }).dblclick();
  await expect(page.locator("canvas")).toBeVisible();
  await page.waitForTimeout(400);
  await expect(page.locator("canvas")).toBeVisible();
});

test("reduced motion fades instead of dissolving", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await writeAndRelease(page);
  await expect(page.getByTestId("fading-sheet")).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(closing(page)).toBeVisible();
});

test("without canvas the letter still goes", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await writeAndRelease(page);
  await expect(page.getByTestId("fading-sheet")).toBeVisible();
  await expect(closing(page)).toBeVisible();
});

test("the keyboard alone can finish the journey", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "No hardware keyboard");
  await page.goto("/en/");
  await page.getByRole("button", { name: "Begin writing" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Your letter")).toBeFocused();
  await page.keyboard.type("Fictional");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Let this one go?" })).toBeFocused();
  for (const name of ["Keep writing", "Let it go"]) {
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name })).toBeFocused();
  }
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
  await page.getByRole("button", { name: "Read it over" }).click();
  await inspect();
  await page.getByRole("button", { name: "Let it go" }).click();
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
  await expect(page.getByRole("button", { name: "เริ่มเขียน" })).toBeVisible();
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
    await page.getByRole("button", { name: "เริ่มเขียน" }).click();
    await page.getByLabel("ข้อความในจดหมาย").fill("ยาว".repeat(300) + "x".repeat(300));
    expect(await fits(), `writing at ${width}`).toBe(true);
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
