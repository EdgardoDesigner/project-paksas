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
    const classes = await ctx.db.query("classes").order("asc").take(200);
    return await Promise.all(classes.map(async (cls) => {
      const teacher = await ctx.db.get("users", cls.teacherId);
      const enrollments = await ctx.db.query("enrollments").withIndex("by_classId", (q) => q.eq("classId", cls._id)).take(500);
      const materials = await ctx.db.query("materials").withIndex("by_classId", (q) => q.eq("classId", cls._id)).take(500);
      return {
        _id: cls._id,
        name: cls.name,
        subject: cls.subject,
        academicTerm: cls.academicTerm,
        teacherId: cls.teacherId,
        teacherName: teacher?.fullName ?? "Guru tidak ditemukan",
        studentCount: enrollments.filter((e) => e.status === "ACTIVE").length,
        materialCount: materials.length,
      };
    }));
  },
});

export const listMaterials = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx, args.token);
    assertRole(actor, ["SUPER_ADMIN"]);
    const materials = await ctx.db.query("materials").order("desc").take(200);
    return await Promise.all(materials.map(async (m) => {
      const cls = await ctx.db.get("classes", m.classId);
      return { _id: m._id, title: m.title, description: m.description, className: cls ? `${cls.name} · ${cls.subject}` : "Kelas dihapus", isPublished: m.isPublished, createdAt: m.createdAt };
    }));
  },
});

export const createClass = mutation({
  args: { token: v.string(), name: v.string(), subject: v.string(), academicTerm: v.string(), teacherId: v.id("users") },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx, args.token);
    assertRole(actor, ["SUPER_ADMIN"]);
    const name = args.name.trim();
    const subject = args.subject.trim();
    const academicTerm = args.academicTerm.trim();
    if (name.length < 2 || name.length > 80 || subject.length < 2 || subject.length > 80 || academicTerm.length < 3 || academicTerm.length > 40) {
      throw new Error("INVALID: Nama kelas, mapel, atau tahun ajaran tidak valid.");
    }
    const teacher = await ctx.db.get("users", args.teacherId);
    if (!teacher || teacher.role !== "GURU" || !teacher.isActive) throw new Error("INVALID: Guru pengampu tidak valid.");
    const now = Date.now();
    const id = await ctx.db.insert("classes", { teacherId: args.teacherId, name, subject, academicTerm, createdAt: now, updatedAt: now });
    return { id };
  },
});

function youtubeId(url: string): string | undefined {
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  return match?.[1];
}

export const createMaterial = mutation({
  args: { token: v.string(), classId: v.id("classes"), title: v.string(), description: v.string(), youtubeUrl: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx, args.token);
    assertRole(actor, ["SUPER_ADMIN"]);
    const title = args.title.trim();
    const description = args.description.trim();
    if (title.length < 2 || title.length > 160 || description.length > 5000) throw new Error("INVALID: Judul atau isi materi tidak valid.");
    const cls = await ctx.db.get("classes", args.classId);
    if (!cls) throw new Error("INVALID: Kelas tidak ditemukan.");
    const url = args.youtubeUrl?.trim() || undefined;
    const videoId = url ? youtubeId(url) : undefined;
    if (url && !videoId) throw new Error("INVALID: Tautan YouTube tidak valid.");
    const existing = await ctx.db.query("materials").withIndex("by_classId", (q) => q.eq("classId", args.classId)).take(500);
    const now = Date.now();
    const id = await ctx.db.insert("materials", {
      classId: args.classId, authorId: cls.teacherId, title, description,
      youtubeUrl: url, youtubeVideoId: videoId,
      orderIndex: existing.length + 1, isPublished: true, createdAt: now, updatedAt: now,
    });
    return { id };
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
