import { test, expect, type Page } from "@playwright/test";
import type { followUp } from "../src/lib/conversation";

type Request = ReturnType<typeof followUp> & { lang: string };
const letter = {
  title: "Example energy bill",
  summary: "This bill is for electricity.",
  action: "Check the meter.",
  deadline: "20 January 2027",
  amount: "RM82.00",
  warning: "",
  evidence: ["Private excerpt on the page"],
};

async function start(
  page: Page,
  respond: (args: Request) => Promise<string | null>,
) {
  await page.route("**/api/query", (route) =>
    route.fulfill({
      json: {
        status: "success",
        value: { ai: true, mic: false, speech: false, video: false },
      },
    }),
  );
  await page.route("**/api/action", async (route) => {
    const { path, args } = route.request().postDataJSON();
    expect(["providers:explain", "providers:ask"]).toContain(path);
    const value =
      path === "providers:explain" ? letter : await respond(args[0]);
    await route.fulfill({
      json:
        value === null
          ? { status: "error", errorMessage: "Simulated outage" }
          : { status: "success", value },
    });
  });
  await page.goto("/");
}

async function previewLetter(page: Page) {
  const png = await page.evaluate(
    () => document.createElement("canvas").toDataURL().split(",")[1],
  );
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles({
      name: "test.png",
      mimeType: "image/png",
      buffer: Buffer.from(png, "base64"),
    });
  await expect(page.getByText(/Google may charge/)).toBeVisible();
}

async function onlineLetter(page: Page) {
  await previewLetter(page);
  await page.getByText("Send to Gemini for AI explanation").click();
  await expect(page.getByText(/up to four recent questions/)).toBeVisible();
}

test("photo analysis waits for an explicit click and handles provider errors separately", async ({
  page,
}) => {
  await start(page, async () => {
    throw Error("Unexpected question");
  });
  let calls = 0;
  await page.route("**/api/action", async (route) => {
    const { path, args } = route.request().postDataJSON();
    expect(path).toBe("providers:explain");
    expect(Buffer.from(args[0].photo.$bytes, "base64").subarray(0, 3)).toEqual(
      Buffer.from([255, 216, 255]),
    );
    calls++;
    await route.fulfill({
      json:
        calls === 1
          ? { status: "error", errorMessage: "Provider failure" }
          : { status: "success", value: null },
    });
  });
  await previewLetter(page);
  expect(calls).toBe(0);
  const send = page.getByText("Send to Gemini for AI explanation");
  await send.click();
  await expect(page.getByRole("alert")).toContainText(
    "Gemini couldn’t complete",
  );
  await expect(
    page.getByText("Read on this device", { exact: true }),
  ).toBeEnabled();
  await send.click();
  await expect(page.getByRole("alert")).toContainText(
    "couldn’t read that clearly",
  );
  expect(calls).toBe(2);
});

async function ask(page: Page, question: string) {
  const box = page.getByRole("textbox");
  await box.fill(question);
  await box.press("Enter");
}

test("offline follow-ups use the most recent topic and stay out of saved summaries", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 750 });
  await start(page, async () => {
    throw Error("Sample sent to provider");
  });
  await page.getByText("Tax notice", { exact: true }).click();
  const chat = page.getByRole("log");
  const answer = chat.locator("p").last();
  await page.getByText("How much is it?").click();
  await page.getByRole("button", { name: "Where does it say that?" }).click();
  await expect(chat.locator("blockquote")).toContainText(
    "Baki cukai yang perlu dibayar: RM350.00",
  );
  await ask(page, "Can you repeat that?");
  await expect(answer).toHaveText("RM350.00");
  await ask(page, "Can I pay it in parts?");
  await expect(answer).toContainText("RM350.00");
  await expect(answer).toContainText("if you can pay in instalments");
  await page.getByText("When is it due?").click();
  await ask(page, "What if I miss it?");
  await expect(answer).toContainText("31 January 2027");
  await expect(answer).toContainText("what happens if you miss the deadline");
  await ask(page, "Is the amount RM999?");
  await expect(answer).toHaveText("RM350.00");
  await ask(page, "x".repeat(400));
  await expect(answer).toContainText("Do you mean");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await page.getByText("Save to history").click();
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toMatch(
    /miss it|RM999|repeat that/,
  );
  await page.getByRole("button", { name: "History", exact: true }).click();
  await page.locator(".stored .choice").click();
  await expect(chat.locator(".message")).toHaveCount(0);
  await ask(page, "Can you repeat that?");
  await expect(answer).toContainText("Do you mean");
});

test("a spoken follow-up stays editable in all four languages and clears with the letter", async ({
  page,
}) => {
  await page.addInitScript(() => {
    class Recognition {
      lang = "";
      onresult?: (event: unknown) => void;
      start() {
        const repeat: Record<string, string> = {
          "en-MY": "Repeat that",
          "ms-MY": "Ulang sekali lagi",
          "zh-CN": "再说一次",
          "zh-HK": "再講多次",
        };
        this.onresult?.({ results: [[{ transcript: repeat[this.lang] }]] });
      }
      abort() {}
    }
    Object.defineProperty(window, "SpeechRecognition", { value: Recognition });
  });
  await start(page, async () => {
    throw Error("Sample sent to provider");
  });
  await page.locator(".cat3").click();
  for (const [i, label] of [
    "Start recording",
    "Mula rakam",
    "开始录音",
    "開始錄音",
  ].entries()) {
    await page.locator(".language").click();
    await page.locator(".popup .choice").nth(i).click();
    await expect(page.locator(".message")).toHaveCount(0);
    await page.locator("aside .choice").nth(2).click();
    await page.locator(".speak").click();
    await page.getByRole("button", { name: label }).click();
    await expect(page.getByRole("textbox")).not.toHaveValue("");
    await expect(page.locator(".message")).toHaveCount(1);
    await page.getByRole("textbox").press("Enter");
    await expect(page.locator(".message p")).toHaveText(["RM82.00", "RM82.00"]);
  }
  await page.locator(".back").click();
  await page.locator(".cat0").click();
  await ask(page, "再講多次");
  await expect(page.locator(".message p")).toContainText("你想問");
});

test("online requests include just the last four completed exchanges and a filtered summary", async ({
  page,
}) => {
  const calls: Request[] = [];
  await start(page, async (args) => {
    calls.push(args);
    return "Answer " + calls.length;
  });
  await onlineLetter(page);
  const questions = [
    "What is this?",
    "When is it due?",
    "What if I miss it?",
    "Contact me at guest@example.test",
    "Check 123456-78-9012",
    "What about https://example.test/pay?",
  ];
  for (const [i, question] of questions.entries()) {
    await ask(page, question);
    await expect(page.locator(".message p").last()).toHaveText(
      "Answer " + (i + 1),
    );
  }
  expect(calls[0].history).toEqual([]);
  expect(calls[5].history).toEqual([
    { question: questions[1], answer: "Answer 2" },
    { question: questions[2], answer: "Answer 3" },
    { question: "Contact me at […]", answer: "Answer 4" },
    { question: "Check […]", answer: "Answer 5" },
  ]);
  expect(calls[5].question).toBe("What about […]");
  expect(calls[5].facts.amount).toBe(letter.amount);
  expect(JSON.stringify(calls)).not.toMatch(
    /evidence|excerpt|example\.test|123456|photo|\$bytes/,
  );
  await page.getByText("Clear chat").click();
  await expect(page.locator(".message")).toHaveCount(0);
  await ask(page, "Again?");
  await expect(page.locator(".message p")).toHaveText("Answer 7");
  expect(calls[6].history).toEqual([]);
});

test("an outage uses the local topic and does not resend the failed turn", async ({
  page,
}) => {
  const calls: Request[] = [];
  await start(page, async (args) => {
    calls.push(args);
    return calls.length === 2 ? null : "The date is " + letter.deadline;
  });
  await onlineLetter(page);
  await page.getByText("When is it due?").click();
  await expect(page.locator(".message p")).toContainText(letter.deadline);
  await ask(page, "What if I miss it?");
  await expect(page.getByRole("log")).toContainText(
    "This answer comes from your device",
  );
  await expect(page.locator(".message p").last()).toContainText(
    letter.deadline,
  );
  await ask(page, "Say that again");
  await expect(page.locator(".message p").last()).toHaveText(
    "The date is " + letter.deadline,
  );
  expect(calls[2].history).toEqual([
    { question: "When is it due?", answer: "The date is " + letter.deadline },
  ]);
});

test("clearing a pending question discards its late reply", async ({
  page,
}) => {
  let release!: (answer: string) => void;
  const reply = new Promise<string>((resolve) => {
    release = resolve;
  });
  const calls: Request[] = [];
  await start(page, async (args) => {
    calls.push(args);
    return calls.length === 1 ? reply : "New answer";
  });
  await onlineLetter(page);
  await ask(page, "When is it due?");
  await expect(page.getByRole("log")).toContainText("Aina is reading");
  await expect.poll(() => calls.length).toBe(1);
  await expect(
    page.getByRole("button", { name: "How much is it?" }),
  ).toBeDisabled();
  await page.getByText("Clear chat").click();
  const done = page.waitForResponse("**/api/action");
  release("Old answer");
  await done;
  await ask(page, "How much is it?");
  await expect(page.locator(".message p")).toHaveText(["New answer"]);
  expect(calls[1].history).toEqual([]);
});
