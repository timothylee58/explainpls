import { query, internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { cloudReadingEnabled } from "./readingPolicy";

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
    kind: v.union(v.literal("video"), v.literal("speech"), v.literal("read")),
  },
  handler: async (ctx, { kind }) => {
    const hour = Math.floor(Date.now() / 3600000);
    const row = await ctx.db
      .query("budgets")
      .withIndex("by_kind", (q) => q.eq("kind", kind))
      .unique();
    const count = row?.hour === hour ? row.count + 1 : 1;
    if (count > (kind === "video" ? 6 : 60)) return false;
    if (row) await ctx.db.patch(row._id, { hour, count });
    else await ctx.db.insert("budgets", { hour, count, kind });
    return true;
  },
});
