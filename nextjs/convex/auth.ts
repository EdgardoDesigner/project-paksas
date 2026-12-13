import { v } from "convex/values";
import { query } from "./_generated/server";

export const login = query({
  args: { identifier: v.string(), password: v.string() },
  handler: async (ctx, args) => {
    const identifier = args.identifier.trim().toLowerCase();
    const users = await ctx.db.query("users").collect();
    const user = users.find(
      (candidate) =>
        candidate.isActive &&
        (candidate.email.toLowerCase() === identifier ||
          candidate.identifier.toLowerCase() === identifier) &&
        candidate.passwordHash === args.password,
    );

    if (!user) return null;
    return {
      id: user._id,
      name: user.fullName,
      email: user.email,
      identifier: user.identifier,
      role: user.role === "SISWA" ? "siswa" : user.role === "GURU" ? "guru" : "admin",
    };
  },
});
