import { expect, test } from "@playwright/test";
import { ask, checkGemini, explain } from "../convex/providers";
import { followUp } from "../src/lib/conversation";
import type { Facts } from "../src/copy";

type Context = ReturnType<typeof followUp>;
// Invoke the registered Convex action in this test worker with no real backend.
const { _handler: answer } = ask as unknown as {
  _handler: (
    ctx: { runMutation: () => Promise<boolean> },
    args: Context & { lang: "ms" },
  ) => Promise<string>;
};

const { _handler: preflight } = checkGemini as unknown as {
  _handler: () => Promise<{ status: string; httpStatus?: number }>;
};
const { _handler: readPhoto } = explain as unknown as {
  _handler: (
    ctx: { runMutation: () => Promise<boolean> },
    args: { lang: "en"; photo: ArrayBuffer; local: string },
  ) => Promise<Facts | null>;
};

test("Gemini preflight uses only model metadata and never exposes credentials", async () => {
  const originalFetch = globalThis.fetch;
  const originalEnv = process.env;
  const calls: string[] = [];
  let status = 403;
  globalThis.fetch = async (url, init) => {
    calls.push(String(url));
    expect(init?.body).toBeUndefined();
    expect(init?.method ?? "GET").toBe("GET");
    expect(new Headers(init?.headers).has("x-goog-api-key")).toBe(true);
    return Response.json(
      { name: "models/test", supportedGenerationMethods: ["generateContent"] },
      { status },
    );
  };
  process.env = {
    ...originalEnv,
    GEMINI_MODEL: "models/test",
    GEMINI_API_KEY: "",
  };
  try {
    expect(await preflight()).toEqual({ status: "missing_key" });
    expect(calls).toHaveLength(0);
    process.env.GEMINI_API_KEY = "local-test-only";
    expect(await preflight()).toEqual({ status: "rejected", httpStatus: 403 });
    status = 200;
    expect(await preflight()).toEqual({
      status: "ready",
      model: "models/test",
    });
    expect(calls).toEqual(
      Array(2).fill(
        "https://generativelanguage.googleapis.com/v1beta/models/test",
      ),
    );
  } finally {
    globalThis.fetch = originalFetch;
    process.env = originalEnv;
  }
});

test("CLOUD_READING=off stops configured Gemini reading a letter or answering with history", async () => {
  const originalFetch = globalThis.fetch;
  const originalEnv = process.env;
  let calls = 0;
  const ctx = {
    runMutation: async () => {
      calls++;
      return true;
    },
  };
  process.env = {
    ...originalEnv,
    GEMINI_API_KEY: "local-test-only",
    CLOUD_READING: "off",
  };
  globalThis.fetch = async () => {
    calls++;
    throw Error("Unexpected provider call");
  };
  try {
    await expect(
      readPhoto(ctx, {
        lang: "en",
        photo: new Uint8Array([255, 216, 255, 217]).buffer,
        local: "",
      }),
    ).rejects.toThrow("Cloud letter reading is disabled");
    const facts = {
      title: "Example",
      summary: "",
      amount: "RM82.00",
      deadline: "",
      action: "",
      warning: "",
    };
    const args = followUp(facts, "Bila?", [
      { question: "Previous", answer: "Answer" },
    ]);
    await expect(answer(ctx, { ...args, lang: "ms" })).rejects.toThrow(
      "Cloud letter reading is disabled",
    );
    expect(calls).toBe(0);
  } finally {
    globalThis.fetch = originalFetch;
    process.env = originalEnv;
  }
});

test("context helper independently bounds and filters candidate future cloud context", () => {
  const facts = {
    title: "Sample",
    amount: "RM82.00",
    deadline: "",
    action: "Check the meter.",
    warning: "",
    summary: "Read https://example.test/letter",
  };
  const history = Array.from({ length: 8 }, (_, i) => ({
    question: "Question " + i + " about 123456-78-9012",
    answer: "Reply to guest@example.test " + "a".repeat(900),
  }));
  const data = followUp(facts, "Bila? " + "x".repeat(500), history);
  expect(data.history.map((t) => t.question)).toEqual(
    [4, 5, 6, 7].map((n) => "Question " + n + " about […]"),
  );
  expect(data.history[0].answer.length).toBeLessThanOrEqual(800);
  expect(data.question).toHaveLength(400);
  expect(JSON.stringify(data)).not.toMatch(/example\.test|123456/);
  expect(data.facts.amount).toBe("RM82.00");
});
