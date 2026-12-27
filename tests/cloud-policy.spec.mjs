import { test, expect } from "@playwright/test";
import { capabilities } from "../convex/letters.ts";
import { ask, explain } from "../convex/providers.ts";

test("cloud actions stay disabled even with a configured key", async () => {
  const previous = process.env.GEMINI_API_KEY;
  const oldFetch = globalThis.fetch;
  let providerCalls = 0;
  let budgetCalls = 0;
  process.env.GEMINI_API_KEY = "fake-test-key-never-sent";
  globalThis.fetch = async () => {
    providerCalls++;
    throw new Error("Unexpected provider call");
  };
  const ctx = {
    runMutation: async () => {
      budgetCalls++;
      throw new Error("Unexpected budget mutation");
    },
  };
  try {
    expect((await capabilities._handler({}, {})).ai).toBe(false);
    await expect(
      explain._handler(ctx, { photo: new ArrayBuffer(1), lang: "en" }),
    ).rejects.toThrow("Cloud letter reading is disabled");
    await expect(
      ask._handler(ctx, {
        question: "How much?",
        facts: {
          title: "Example",
          summary: "",
          amount: "RM350.00",
          deadline: "",
          action: "",
          warning: "",
        },
        lang: "en",
      }),
    ).rejects.toThrow("Cloud letter reading is disabled");
    expect(providerCalls).toBe(0);
    expect(budgetCalls).toBe(0);
  } finally {
    globalThis.fetch = oldFetch;
    if (previous === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previous;
  }
});
