import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

const DEFAULT_KEY = "sifora-main";

export const get = query({
  args: { key: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const key = args.key ?? DEFAULT_KEY;
    const row = await ctx.db
      .query("lmsSnapshots")
      .withIndex("by_key", (q) => q.eq("key", key))
      .first();
    return row ? row.payload : null;
  },
});

export const save = mutation({
  args: {
    key: v.optional(v.string()),
    payload: v.any(),
  },
  handler: async (ctx, args) => {
    const key = args.key ?? DEFAULT_KEY;
    const existing = await ctx.db
      .query("lmsSnapshots")
      .withIndex("by_key", (q) => q.eq("key", key))
      .first();

    const now = Date.now();
    if (existing) {
      await ctx.db.patch(existing._id, {
        payload: args.payload,
        updatedAt: now,
      });
    } else {
      await ctx.db.insert("lmsSnapshots", {
        key,
        payload: args.payload,
        updatedAt: now,
      });
    }
    return { ok: true, updatedAt: now };
  },
});

