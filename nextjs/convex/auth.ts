import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  AppError,
  SESSION_TTL_MS,
  assertRole,
  findActorByToken,
  requireActor,
} from "./lib/auth";
import { DUMMY_PASSWORD_HASH, hashPassword, verifyPassword } from "./lib/password";

function normalizeIdentifier(value: string) {
  return value.trim().toLowerCase();
}

function randomToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function publicUser(user: {
  _id: string;
  fullName: string;
  email: string;
  identifier: string;
  role: "SUPER_ADMIN" | "GURU" | "SISWA";
}) {
  return {
    id: user._id,
    name: user.fullName,
    email: user.email,
    identifier: user.identifier,
    role:
      user.role === "SISWA"
        ? ("siswa" as const)
        : user.role === "GURU"
          ? ("guru" as const)
          : ("admin" as const),
  };
}

/**
 * Login membuat sesi server-side dan mengembalikan token.
 * Token hanya boleh disimpan di HttpOnly cookie oleh API route Next.js.
 */
export const login = mutation({
  args: {
    identifier: v.string(),
    password: v.string(),
    userAgent: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identifier = normalizeIdentifier(args.identifier);
    if (!identifier || identifier.length > 254) {
      throw new AppError("INVALID", "Email/NIS tidak valid");
    }
    if (!args.password || args.password.length > 200) {
      throw new AppError("INVALID", "Kata sandi tidak valid");
    }

    let user = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", identifier))
      .first();

    if (!user) {
      user = await ctx.db
        .query("users")
        .withIndex("by_identifier", (q) => q.eq("identifier", args.identifier.trim()))
        .first();
    }

    // Tetap jalankan verifikasi hash agar timing tidak membocorkan akun.
    const verified = await verifyPassword(user?.passwordHash || DUMMY_PASSWORD_HASH, args.password);

    if (!verified.valid) {
      // Keep invalid legacy credentials close to the PBKDF2 timing of real accounts.
      if (verified.needsRehash) await verifyPassword(DUMMY_PASSWORD_HASH, args.password);
    }
    if (!user || !verified.valid || !user.isActive) {
      throw new AppError("UNAUTHORIZED", "Kredensial tidak cocok");
    }

    if (verified.needsRehash) {
      await ctx.db.patch("users", user._id, { passwordHash: await hashPassword(args.password), updatedAt: Date.now() });
    }

    const now = Date.now();
    const token = randomToken();
    await ctx.db.insert("sessions", {
      token,
      userId: user._id,
      createdAt: now,
      expiresAt: now + SESSION_TTL_MS,
      userAgent: args.userAgent?.slice(0, 300),
    });

    // Bersihkan sesi kedaluwarsa milik user ini (maksimal 20 per login).
    const oldSessions = await ctx.db
      .query("sessions")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .take(20);
    for (const session of oldSessions) {
      if (session.expiresAt <= now) {
        await ctx.db.delete("sessions", session._id);
      }
    }

    return { user: publicUser(user), token };
  },
});

export const session = query({
  args: { token: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const actor = await findActorByToken(ctx, args.token);
    if (!actor) return null;
    return publicUser(actor);
  },
});

export const logout = mutation({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const session = await ctx.db
      .query("sessions")
      .withIndex("by_token", (q) => q.eq("token", args.token))
      .first();
    if (session) await ctx.db.delete("sessions", session._id);
    return { ok: true };
  },
});

/** One-time admin-only migration for legacy plaintext password records. */
export const migrateLegacyPasswords = mutation({
  args: { token: v.string(), cursor: v.optional(v.union(v.string(), v.null())) },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx, args.token);
    assertRole(actor, ["SUPER_ADMIN"]);
    const page = await ctx.db.query("users").order("asc").paginate({
      cursor: args.cursor ?? null,
      numItems: 5,
    });
    let migrated = 0;
    for (const user of page.page) {
      if (user.passwordHash.startsWith("pbkdf2-sha256$")) continue;
      if (user.passwordHash.startsWith("sha256:")) continue;
      await ctx.db.patch("users", user._id, {
        passwordHash: await hashPassword(user.passwordHash),
        updatedAt: Date.now(),
      });
      migrated++;
    }
    return { migrated, continueCursor: page.continueCursor, isDone: page.isDone };
  },
});

export const me = query({
  args: { token: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx, args.token);
    return publicUser(actor);
  },
});
