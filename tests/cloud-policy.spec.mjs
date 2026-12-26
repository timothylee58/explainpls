import { test, expect } from "@playwright/test";
import { capabilities } from "../convex/letters.ts";
import { ask, explain } from "../convex/providers.ts";
import { amountConfirmed, dateConfirmed } from "../convex/readingPolicy.ts";

// A tiny JPEG-shaped buffer: the action only checks the first byte and size.
const photo = new Uint8Array([255, 216, 255, 224]).buffer;
const gemini = (facts) => ({
  ok: true,
  json: async () => ({
    candidates: [{ content: { parts: [{ text: JSON.stringify(facts) }] } }],
  }),
});
const letter = {
  title: "Income tax balance",
  summary: "LHDN says RM350.00 is due by 31 Januari 2027.",
  amount: "RM350.00",
  deadline: "31 Januari 2027",
  action: "Check MyTax before paying RM350.00.",
  warning: "",
  evidence: [
    "Baki cukai yang perlu dibayar: RM350.00",
    "Tarikh akhir bayaran: 31 Januari 2027",
  ],
};

function withEnv(env, fn) {
  return async () => {
    const saved = {};
    for (const k of Object.keys(env)) {
      saved[k] = process.env[k];
      if (env[k] === undefined) delete process.env[k];
      else process.env[k] = env[k];
    }
    const oldFetch = globalThis.fetch;
    try {
      await fn();
    } finally {
      globalThis.fetch = oldFetch;
      for (const k of Object.keys(saved)) {
        if (saved[k] === undefined) delete process.env[k];
        else process.env[k] = saved[k];
      }
    }
  };
}

test(
  "CLOUD_READING=off keeps both cloud actions off before budget or provider calls",
  withEnv(
    { GEMINI_API_KEY: "fake-test-key-never-sent", CLOUD_READING: "off" },
    async () => {
      let calls = 0;
      globalThis.fetch = async () => {
        calls++;
        throw new Error("Unexpected provider call");
      };
      const ctx = {
        runMutation: async () => {
          calls++;
          throw new Error("Unexpected budget mutation");
        },
      };
      expect((await capabilities._handler({}, {})).ai).toBe(false);
      await expect(
        explain._handler(ctx, { photo, lang: "en", local: "" }),
      ).rejects.toThrow("Cloud letter reading is disabled");
      await expect(
        ask._handler(ctx, { question: "How much?", facts: "x", lang: "en" }),
      ).rejects.toThrow("Cloud letter reading is disabled");
      expect(calls).toBe(0);
    },
  ),
);

test(
  "Gemini's amount and date show only when the phone's reading has them",
  withEnv(
    { GEMINI_API_KEY: "fake-test-key-never-sent", CLOUD_READING: undefined },
    async () => {
      globalThis.fetch = async () => gemini(letter);
      const ctx = { runMutation: async () => true };
      expect((await capabilities._handler({}, {})).ai).toBe(true);

      const ocr =
        "Baki cukai yang perlu dibayar: RM 350.00\nTarikh akhir bayaran: 31 Januari 2027";
      const ok = await explain._handler(ctx, { photo, lang: "en", local: ocr });
      expect(ok.amount).toBe("RM350.00");
      expect(ok.deadline).toBe("31 Januari 2027");
      expect(ok.unconfirmed).toBe(false);

      const misread = "Baki cukai yang perlu dibayar: RM 530.00";
      const held = await explain._handler(ctx, {
        photo,
        lang: "en",
        local: misread,
      });
      expect(held.amount).toBe("");
      expect(held.deadline).toBe("");
      expect(held.unconfirmed).toBe(true);
      expect(held.summary).not.toContain("RM350.00");
      expect(held.action).not.toContain("RM350.00");
      expect(held.evidence).toHaveLength(0);

      const nothing = await explain._handler(ctx, {
        photo,
        lang: "en",
        local: "",
      });
      expect(nothing.amount).toBe("");
      expect(nothing.unconfirmed).toBe(true);
    },
  ),
);

test("amount and date matching tolerates OCR spacing but not other values", () => {
  expect(amountConfirmed("RM1,234.50", "Jumlah RM 1 234.50 perlu dibayar")).toBe(true);
  expect(amountConfirmed("RM1,234.50", "Jumlah RM1234.5")).toBe(true);
  expect(amountConfirmed("RM1,234.50", "Jumlah RM1,243.50")).toBe(false);
  expect(amountConfirmed("RM0.00", "RM0.00")).toBe(false);
  expect(amountConfirmed("RM10 or RM20", "RM10 RM20")).toBe(false);
  expect(dateConfirmed("31 Januari 2027", "tarikh: 31  Januari\n2027")).toBe(true);
  expect(dateConfirmed("31 Januari 2027", "tarikh: 13 Januari 2027")).toBe(false);
  expect(dateConfirmed("15/01/2027", "Tarikh: 15.01.2027")).toBe(true);
  expect(dateConfirmed("2027", "2027")).toBe(false);
  expect(dateConfirmed("Jan", "Jan")).toBe(false);
  expect(amountConfirmed("RM350.00", "RM350.00 31/01/2027")).toBe(true);
  expect(amountConfirmed("RM1,234.50", "RM 1\n234.50")).toBe(false);
});
