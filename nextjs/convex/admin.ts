import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { assertRole, requireActor } from "./lib/auth";
import { hashPassword } from "./lib/password";

const roles = v.union(v.literal("SUPER_ADMIN"), v.literal("GURU"), v.literal("SISWA"));

export const listUsers = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx, args.token);
    assertRole(actor, ["SUPER_ADMIN"]);
    const users = await ctx.db.query("users").order("desc").take(200);
    return users.map(({ _id, role, identifier, email, fullName, isActive, createdAt }) => ({
      id: _id,
      role,
      identifier,
      email,
      fullName,
      isActive,
      createdAt,
    }));
  },
});

export const createUser = mutation({
  args: {
    token: v.string(),
    role: roles,
    identifier: v.string(),
    fullName: v.string(),
    email: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx, args.token);
    assertRole(actor, ["SUPER_ADMIN"]);
    const identifier = args.identifier.trim();
    const fullName = args.fullName.trim();
    const email = (args.email?.trim().toLowerCase() || `${identifier}@sinbar.local`);
    if (identifier.length < 3 || identifier.length > 80 || fullName.length < 2 || fullName.length > 120) {
      throw new Error("Nama atau identitas akun tidak valid.");
    }
    if (email.length > 254 || !email.includes("@")) throw new Error("Format email tidak valid.");
    const duplicateIdentifier = await ctx.db.query("users")
      .withIndex("by_identifier", (q) => q.eq("identifier", identifier)).first();
    const duplicateEmail = await ctx.db.query("users")
      .withIndex("by_email", (q) => q.eq("email", email)).first();
    if (duplicateIdentifier || duplicateEmail) throw new Error("NIS/ID atau email sudah digunakan.");

    const temporaryPassword = Array.from(crypto.getRandomValues(new Uint8Array(18)), (byte) => byte.toString(16).padStart(2, "0")).join("");
    const now = Date.now();
    const id = await ctx.db.insert("users", {
      role: args.role,
      identifier,
      email,
      passwordHash: await hashPassword(temporaryPassword),
      fullName,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });
    return { id, role: args.role, identifier, email, fullName, temporaryPassword };
  },
});
