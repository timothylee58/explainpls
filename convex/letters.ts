import { query, internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { cloudReadingEnabled } from "./readingPolicy";
import { advanceBudget } from "./budgetPolicy";

export const capabilities = query({
  args: {},
  handler: () => ({
    ai: cloudReadingEnabled() && Boolean(process.env.GEMINI_API_KEY),
    mic: Boolean(process.env.ASSEMBLYAI_API_KEY),
    speech: Boolean(process.env.HEDRA_API_KEY && process.env.HEDRA_VOICE_ID),
    video: Boolean(
      process.env.HEDRA_API_KEY &&
        process.env.HEDRA_VOICE_ID &&
        process.env.HEDRA_AVATAR_ID &&
        process.env.HEDRA_MODEL_SLUG,
    ),
  }),
});

export const consume = internalMutation({
  args: {
    kind: v.union(
      v.literal("video"),
      v.literal("speech"),
      v.literal("read"),
      v.literal("transcript"),
    ),
  },
  handler: async (ctx, { kind }) => {
    const row = await ctx.db
      .query("budgets")
      .withIndex("by_kind", (q) => q.eq("kind", kind))
      .unique();
    const next = advanceBudget(kind, row, Date.now());
    if (!next) return false;
    if (row) await ctx.db.patch(row._id, next);
    else await ctx.db.insert("budgets", { ...next, kind });
    return true;
  },
});
