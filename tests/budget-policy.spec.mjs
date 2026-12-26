import { test, expect } from "@playwright/test";
import { consume } from "../convex/letters.ts";

test("internal mutation writes all counters atomically and refuses the third call", async () => {
  let current = null;
  let writes = 0;
  const ctx = {
    db: {
      query: () => ({
        withIndex: () => ({ unique: async () => current }),
      }),
      insert: async (_table, fields) => {
        current = { ...fields, _id: "fake-row" };
        writes++;
      },
      patch: async (_id, fields) => {
        current = { ...current, ...fields };
        writes++;
      },
    },
  };
  const previous = Date.now;
  Date.now = () => Date.UTC(2026, 11, 25, 10, 0, 0);
  try {
    expect(await consume._handler(ctx, { kind: "transcript" })).toBe(true);
    expect(await consume._handler(ctx, { kind: "transcript" })).toBe(true);
    expect(await consume._handler(ctx, { kind: "transcript" })).toBe(false);
    expect(writes).toBe(2);
    expect(current).toMatchObject({
      kind: "transcript",
      count: 2,
      dayCount: 2,
      minuteCount: 2,
    });
  } finally {
    Date.now = previous;
  }
});
