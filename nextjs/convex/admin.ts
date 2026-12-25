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

export const listClasses = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx, args.token);
    assertRole(actor, ["SUPER_ADMIN"]);
    return await ctx.db.query("classes").order("asc").take(200);
  },
});

export const createUser = mutation({
  args: {
    token: v.string(),
    role: roles,
    identifier: v.string(),
    fullName: v.string(),
    email: v.optional(v.string()),
    password: v.string(),
    classId: v.optional(v.id("classes")),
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
    if (args.password.length < 12 || args.password.length > 200) throw new Error("Sandi minimal 12 karakter.");
    if (args.role === "SISWA" && !args.classId) throw new Error("Siswa wajib ditempatkan ke kelas.");
    const duplicateIdentifier = await ctx.db.query("users")
      .withIndex("by_identifier", (q) => q.eq("identifier", identifier)).first();
    const duplicateEmail = await ctx.db.query("users")
      .withIndex("by_email", (q) => q.eq("email", email)).first();
    if (duplicateIdentifier || duplicateEmail) throw new Error("NIS/ID atau email sudah digunakan.");

    const now = Date.now();
    const id = await ctx.db.insert("users", {
      role: args.role,
      identifier,
      email,
      passwordHash: await hashPassword(args.password),
      fullName,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });
    if (args.role === "SISWA" && args.classId) {
      const cls = await ctx.db.get("classes", args.classId);
      if (!cls) throw new Error("Kelas tidak ditemukan.");
      await ctx.db.insert("enrollments", { classId: args.classId, studentId: id, status: "ACTIVE", joinedAt: now });
    }
    return { id, role: args.role, identifier, email, fullName };
  },
});
