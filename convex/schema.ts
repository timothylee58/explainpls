import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// A fixed set of budget counters. Guest letters never go into the database.
export default defineSchema({
  budgets: defineTable({
    kind: v.string(),
    hour: v.number(),
    count: v.number(),
  }).index("by_kind", ["kind"]),
});
