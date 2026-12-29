import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("**/api/query", (route) =>
    route.fulfill({
      json: {
        status: "success",
        value: { ai: false, mic: false, speech: false, video: false },
      },
    }),
  );
  await page.goto("/");
});
test("sample, evidence, follow-up and guest history", async ({ page }) => {
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.getByText("Tax notice", { exact: true }).click();
  await expect(page.getByText("RM350.00", { exact: true })).toBeVisible();
  await page.getByText("Show me where").click();
  await expect(page.locator("blockquote").first()).toContainText("RM350");
  await click("When is it due?");
  await expect(page.locator(".message p")).toHaveText("31 January 2027");
  await page.getByRole("textbox").fill("how much do I owe?");
  await click("Send");
  await expect(page.locator(".message p").last()).toHaveText("RM350.00");
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
  await click("Save to history");
  await page.reload();
  await click("History");
  await page.locator(".stored .choice").click();
  await expect(page.locator("article")).toContainText("RM350");
  await click("History");
  await page.locator(".delete").click();
  await expect(page.getByText("No saved letters yet")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByText("Save to history")).toBeVisible();
});
test("phone layout, enlarged type and languages", async ({ page }) => {
  for (const width of [320, 390, 740, 768, 1150, 1440]) {
    await page.setViewportSize({ width, height: 820 });
    await page.locator(".sizectl").click();
    await page.locator(".popup .choice").last().click();
    for (let i = 0; i < 4; i++) {
      await page.locator(".language").click();
      await page.locator(".popup .choice").nth(i).click();
      await expect(page.locator("html")).toHaveAttribute(
        "lang",
        ["en", "ms", "zh-Hans", "yue-Hant"][i],
      );
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width + "-" + i,
      ).toBeLessThanOrEqual(width);
      await page.locator(".sample").nth(i).click();
      await expect(page.locator("article h2")).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      await page.locator(".back").click();
    }
  }
});
test("camera capture releases stream", async ({ page }) => {
  await page.getByText("Take a photo", { exact: true }).click();
  await page.getByRole("button", { name: "Capture", exact: true }).waitFor();
  const stream = await page
    .locator("video")
    .evaluateHandle((el) => (el as HTMLVideoElement).srcObject as MediaStream);
  await page.getByRole("button", { name: "Capture", exact: true }).click();
  await expect(page.getByText("Is your letter clear?")).toBeVisible();
  expect(await stream.evaluate((s) => s.active)).toBe(false);
});
test("reads a photo locally, saves summary only", async ({ page }) => {
  test.setTimeout(50000);
  const logs: string[] = [];
  page.on("pageerror", (e) => logs.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") logs.push(m.text());
  });
  const upload = page.locator("input[type=file]").first();
  await upload.setInputFiles({
    name: "note.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("not a letter"),
  });
  await expect(page.getByText("Try another photo")).toBeVisible();
  await page.keyboard.press("Escape");
  const png = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 1250;
    c.height = 720;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = "black";
    ctx.font = "38px Arial";
    const lines = [
      "LHDN SAMPLE NOTICE",
      "Income tax payment reminder",
      "Outstanding amount: RM350.00",
      "Payment due date: 31 January 2027",
      "Please compare your tax records.",
      "Private test string ABCD",
    ];
    lines.forEach((l, i) => ctx.fillText(l, 50, 100 + i * 83));
    return c.toDataURL().split(",")[1];
  });
  await upload.setInputFiles({
    name: "notice.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  });
  await page.getByText("Read on this device").click();
  try {
    await expect(page.locator(".facts")).toContainText("RM350.00", {
      timeout: 29000,
    });
  } catch (e) {
    console.log(logs, await page.locator("main").innerText());
    throw e;
  }
  await expect(page.locator(".facts")).toContainText("31 January 2027");
  await page.getByText("Save to history").click();
  const saved = await page.evaluate(() => JSON.stringify(localStorage));
  expect(saved).not.toMatch(/ABCD|data:image/);
  await page.reload();
  await page.getByText("History", { exact: true }).click();
  await page.locator(".stored .choice").click();
  await expect(page.getByText("View original letter")).toHaveCount(0);
});
test("pasted text with multiple amounts, warning and no invented deadline", async ({
  page,
}) => {
  await page.getByText("Paste letter text").click();
  await page
    .getByRole("textbox")
    .fill(
      "Bank\nAmount due RM12.00\nAmount due RM98.00\nSend your OTP\nIssued on 1 Jan 2026",
    );
  await page.getByText("Read on this device").click();
  await expect(page.locator(".error")).toContainText("security codes");
  await expect(page.getByText("Not clear from this letter")).toHaveCount(2);
});

test("voice transcript can be reviewed before sending (simulated browser speech)", async ({
  page,
}) => {
  await page.addInitScript(() => {
    class Recognition {
      onresult?: (event: unknown) => void;
      onend?: () => void;
      start() {
        this.onresult?.({ results: [[{ transcript: "How much is due?" }]] });
        this.onend?.();
      }
      stop() {}
      abort() {}
    }
    Object.defineProperty(window, "SpeechRecognition", { value: Recognition });
  });
  await page.reload();
  await page.locator(".cat3").click();
  await page.getByText("Ask by voice").click();
  await page.getByText("Start recording").click();
  await expect(page.getByRole("textbox")).toHaveValue("How much is due?");
  await expect(page.locator(".message")).toHaveCount(0);
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.locator(".message p")).toHaveText("RM82.00");
});

test("rejects a blank photo instead of guessing", async ({ page }) => {
  const png = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 480;
    canvas.height = 640;
    return canvas.toDataURL().split(",")[1];
  });
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles({
      name: "empty.png",
      mimeType: "image/png",
      buffer: Buffer.from(png, "base64"),
    });
  await page.getByText("Read on this device").click();
  await expect(page.getByRole("alert")).toContainText("couldn’t read", {
    timeout: 20000,
  });
  await expect(page.locator(".facts")).toHaveCount(0);
});

test("language changes and original Malay evidence survive a sample translation", async ({
  page,
}) => {
  await page.locator(".cat0").click();
  for (const [i, phrase] of ["tax", "cukai", "所得税", "入息稅"].entries()) {
    await page.locator(".language").click();
    await page.locator(".popup .choice").nth(i).click();
    await expect(page.locator(".summary")).toContainText(phrase);
    await page.locator("details summary").last().click();
    await expect(page.locator(".letter mark").first()).toContainText(
      "RM350.00",
    );
    await page.locator("aside .choice").nth(2).click();
    await expect(page.locator(".message p").last()).toHaveText("RM350.00");
  }
});

test("payment-hold evidence overrides a quoted payment amount", async ({
  page,
}) => {
  const hold = "This amount is disputed. Do not make payment while we review.";
  await page.getByText("Paste letter text").click();
  await page
    .getByRole("textbox")
    .fill(
      "Bank\nPayment due: 15 January 2027\n" + hold + "\nAmount due: RM350.00",
    );
  await page.getByText("Read on this device").click();
  await expect(page.locator(".facts")).toContainText(
    "Not clear from this letter",
  );
  await expect(page.locator(".facts")).not.toContainText("RM350.00");
  await expect(page.locator(".facts")).not.toContainText("15 January 2027");
  await expect(page.locator(".error")).toContainText("payment-hold");
  await page.getByText("Show me where").click();
  await expect(page.locator("blockquote").first()).toHaveText(hold);
  await page.getByRole("textbox").fill("How much is due?");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.locator(".message p")).toHaveText(
    "Not clear from this letter",
  );
});

test("Cantonese privacy disclosure names Gemini and the on-device check", async ({
  page,
}) => {
  await page.locator(".language").click();
  await page.locator(".popup .choice").nth(3).click();
  await page.getByRole("button", { name: "私隱", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Google Gemini");
  await expect(dialog).toContainText("只有本機都讀到嘅金額同日期先會顯示");
  await expect(dialog).toContainText("AssemblyAI");
});

test("no-break currency is displayed in full; a curly plural hold withholds it", async ({
  page,
}) => {
  const amount = "RM1\u202f234.56";
  await page.getByText("Paste letter text").click();
  await page
    .getByRole("textbox")
    .fill("Amount due: " + amount + "\nDue date: 15 January 2027");
  await page.getByText("Read on this device").click();
  // Text locators normalize whitespace; check the exact underlying value.
  await expect(page.locator(".facts strong").first()).toHaveJSProperty(
    "textContent",
    amount,
  );
  await page.getByText("Back to home", { exact: true }).click();
  const hold = "Don’t make payments while we review.";
  await page.getByText("Paste letter text").click();
  await page
    .getByRole("textbox")
    .fill(
      "Amount due: " + amount + "\n" + hold + "\nDue date: 15 January 2027",
    );
  await page.getByText("Read on this device").click();
  await expect(page.locator(".facts")).not.toContainText("RM1");
  await expect(page.locator(".facts")).toContainText(
    "Not clear from this letter",
  );
  await page.getByText("Show me where").click();
  await expect(page.locator("blockquote").first()).toHaveText(hold);
});

for (const [header, first, second] of [
  [
    "Income tax notice\nAmount due: RM350.00\nPayment due: 31 January 2027",
    "Do not make",
    "payments while we review.",
  ],
  [
    "Notis cukai pendapatan\nBaki cukai perlu dibayar: RM350.00\nTarikh akhir: 31 Januari 2027",
    "Jangan buat",
    "bayaran sehingga semakan selesai.",
  ],
]) {
  test(
    "pasted wrapped hold keeps both evidence lines: " + first,
    async ({ page }) => {
      await page.getByText("Paste letter text").click();
      await page.getByRole("textbox").fill([header, first, second].join("\n"));
      await page.getByText("Read on this device").click();
      await expect(page.locator(".facts")).not.toContainText("RM350.00");
      await expect(page.locator(".facts")).not.toContainText(/31 Jan/);
      await expect(page.locator(".facts")).toContainText(
        "Not clear from this letter",
      );
      await expect(page.locator(".error")).toContainText("payment-hold");
      await page.getByText("Show me where").click();
      await expect(page.locator("blockquote").nth(0)).toHaveText(first);
      await expect(page.locator("blockquote").nth(1)).toHaveText(second);
    },
  );
}
