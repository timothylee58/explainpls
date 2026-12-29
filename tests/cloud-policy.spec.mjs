import { test, expect } from "@playwright/test";
import { capabilities } from "../convex/letters.ts";
import { ask, explain } from "../convex/providers.ts";
import {
  amountConfirmed,
  dateConfirmed,
  hideDates,
  hideMoney,
  onlyConfirmedDates,
  onlyConfirmedMoney,
} from "../convex/readingPolicy.ts";

// A tiny JPEG-shaped buffer: the action only checks the first byte and size.
const photo = new Uint8Array([255, 216, 255, 224]).buffer;
const gemini = (facts) => ({
  ok: true,
  json: async () => ({
    candidates: [{ content: { parts: [{ text: JSON.stringify(facts) }] } }],
  }),
});
const letter = {
  unreadable: false,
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

      // An amount Gemini didn't quote in an excerpt is withheld and flagged, and
      // a reworded copy in the summary is hidden too.
      globalThis.fetch = async () =>
        gemini({
          ...letter,
          amount: "RM350",
          summary: "You owe RM 350 by 31 January 2027.",
          evidence: ["Tarikh akhir bayaran: 31 Januari 2027"],
        });
      const unquoted = await explain._handler(ctx, {
        photo,
        lang: "en",
        local: ocr,
      });
      expect(unquoted.amount).toBe("");
      expect(unquoted.deadline).toBe("31 Januari 2027");
      expect(unquoted.unconfirmed).toBe(true);
      expect(unquoted.summary).not.toContain("350");
    },
  ),
);

test(
  "follow-up answers call Gemini once, use a budget slot and pass the summary",
  withEnv(
    { GEMINI_API_KEY: "fake-test-key-never-sent", CLOUD_READING: undefined },
    async () => {
      const sent = [];
      globalThis.fetch = async (_url, init) => {
        sent.push(JSON.parse(init.body));
        return {
          ok: true,
          json: async () => ({
            candidates: [
              {
                content: { parts: [{ text: "The letter asks for RM350.00." }] },
              },
            ],
          }),
        };
      };
      const budgets = [];
      const ctx = {
        runMutation: async (_ref, args) => {
          budgets.push(args);
          return true;
        },
      };
      const answer = await ask._handler(ctx, {
        question: "How much?",
        facts: {
          title: "Income tax balance",
          summary: "RM350.00 due 31 Januari 2027",
          amount: "RM350.00",
          deadline: "31 Januari 2027",
          action: "",
          warning: "",
        },
        history: [{ question: "What is this?", answer: "A tax notice." }],
        lang: "en",
      });
      expect(answer).toBe("The letter asks for RM350.00.");
      expect(sent).toHaveLength(1);
      expect(JSON.stringify(sent[0])).toContain("RM350.00 due 31 Januari 2027");
      expect(budgets).toEqual([{ kind: "read" }]);
    },
  ),
);

test(
  "a past payment can't confirm the amount, and other values stay hidden",
  withEnv(
    { GEMINI_API_KEY: "fake-test-key-never-sent", CLOUD_READING: undefined },
    async () => {
      const ctx = { runMutation: async () => true };
      const ocr =
        "Bayaran lepas: RM350.00\nBaki cukai yang perlu dibayar: RM 120.00\nTarikh akhir bayaran: 31 Januari 2027";
      globalThis.fetch = async () =>
        gemini({
          ...letter,
          summary:
            "Pay RM120.00 by 31 Januari 2027. Last time you paid RM350.00 on 2026-06-30.",
          amount: "RM120.00",
          evidence: [
            "Baki cukai yang perlu dibayar: RM120.00",
            "Tarikh akhir bayaran: 31 Januari 2027",
            "Bayaran lepas: RM350.00 pada 30/06/2026",
          ],
        });
      const r = await explain._handler(ctx, { photo, lang: "en", local: ocr });
      expect(r.amount).toBe("RM120.00");
      expect(r.deadline).toBe("31 Januari 2027");
      expect(r.summary).toContain("RM120.00");
      expect(r.summary).toContain("31 Januari 2027");
      expect(r.summary).not.toContain("350");
      expect(r.summary).not.toContain("2026");
      expect(r.evidence).toHaveLength(2);
      expect(r.unconfirmed).toBe(true);

      globalThis.fetch = async () =>
        gemini({
          ...letter,
          evidence: ["Bayaran lepas: RM350.00", ...letter.evidence],
        });
      const past = await explain._handler(ctx, {
        photo,
        lang: "en",
        local: ocr,
      });
      expect(past.amount).toBe("");
      expect(past.summary).not.toContain("350");
    },
  ),
);

test("amount and date matching tolerates OCR spacing but not other values", () => {
  expect(
    amountConfirmed("RM1,234.50", "Jumlah RM 1 234.50 perlu dibayar"),
  ).toBe(true);
  expect(amountConfirmed("RM1,234.50", "Jumlah RM1234.5")).toBe(true);
  expect(amountConfirmed("RM82.00", "MYR 82.00")).toBe(true);
  expect(amountConfirmed("RM350.00", "RM350.00 31/01/2027")).toBe(true);
  expect(amountConfirmed("RM1,234.50", "Jumlah RM1,243.50")).toBe(false);
  expect(amountConfirmed("RM0.00", "RM0.00")).toBe(false);
  expect(amountConfirmed("RM10 or RM20", "RM10 RM20")).toBe(false);
  expect(amountConfirmed("RM1,234.50", "RM 1\n234.50")).toBe(false);
  // Days, years and other numbers without RM never confirm an amount.
  expect(amountConfirmed("RM31.00", "Tarikh 31 Januari 2027")).toBe(false);
  expect(amountConfirmed("RM2027", "Tahun 2027")).toBe(false);
  // A number that runs on into more digits or a comma decimal is not taken.
  expect(amountConfirmed("RM350.00", "RM350,50")).toBe(false);
  expect(amountConfirmed("RM1,234.00", "RM1 2345")).toBe(false);
  expect(amountConfirmed("RM1.00", "RM1 2345")).toBe(false);
  expect(amountConfirmed("RM350.00", "RM\n350.00")).toBe(true);
  expect(
    amountConfirmed(
      "RM350.00",
      "Paid last month RM350.00\nAmount due RM120.00",
    ),
  ).toBe(false);
  expect(
    amountConfirmed(
      "RM120.00",
      "Paid last month RM350.00\nAmount due RM120.00",
    ),
  ).toBe(true);

  expect(dateConfirmed("31 Januari 2027", "tarikh: 31  Januari\n2027")).toBe(
    true,
  );
  expect(dateConfirmed("15/01/2027", "Tarikh: 15.01.2027")).toBe(true);
  expect(dateConfirmed("1/2/2027", "01.02.2027")).toBe(true);
  expect(dateConfirmed("31 Januari 2027", "tarikh: 13 Januari 2027")).toBe(
    false,
  );
  // A shorter date can't match inside a longer one.
  expect(dateConfirmed("1 Januari 2027", "Tarikh: 31 Januari 2027")).toBe(
    false,
  );
  expect(dateConfirmed("2027", "2027")).toBe(false);
  expect(dateConfirmed("Jan", "Jan")).toBe(false);
  expect(dateConfirmed("31/02/2027", "31/02/2027")).toBe(false);
  expect(dateConfirmed("29/02/2028", "29.02.2028")).toBe(true);
});

test("hidden values don't come back through other wording", () => {
  expect(hideMoney("You owe RM 350.00 by Friday.")).toBe(
    "You owe […] by Friday.",
  );
  expect(hideMoney("您需支付 RM350。")).not.toContain("350");
  expect(hideDates("Pay by 31 January 2027 or 15/01/2027.")).toBe(
    "Pay by […] or […].",
  );
  expect(hideDates("请在2027年1月31日前付款")).not.toContain("2027");
  expect(hideDates("Due 2027-01-31, 31 Jan 27 or Jan 31, 2027.")).toBe(
    "Due […], […] or […].",
  );
  expect(hideMoney("Pay RM\n350.00 now.")).toBe("Pay […] now.");
  expect(hideMoney("You owe 350.00 now.", null, 35000)).toBe(
    "You owe […] now.",
  );
});

test("only the confirmed amount and date stay in free text", () => {
  expect(hideMoney("Pay RM120.00, not RM350.00.", 12000)).toBe(
    "Pay RM120.00, not […].",
  );
  expect(hideDates("Due 2027-01-31, also 5 Feb 2027.", "31 Januari 2027")).toBe(
    "Due 2027-01-31, also […].",
  );
  expect(onlyConfirmedMoney("Baki RM120.00, lepas RM350.00", 12000)).toBe(
    false,
  );
  expect(onlyConfirmedDates("Tarikh 31 Januari 2027", "31/1/2027")).toBe(true);
});
