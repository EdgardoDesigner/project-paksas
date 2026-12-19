import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import {
  AppError,
  assertRole,
  isAdmin,
  requireActor,
  requireAssignmentAccess,
  requireClassManageAccess,
  requireEnrollment,
  writeAuditLog,
  type Actor,
} from "./lib/auth";

const MB = 1024 * 1024;
const envNumber = (name: string, fallback: number) => {
  const parsed = Number(process.env[name]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const MAX_IMAGE_SIZE = envNumber("MAX_IMAGE_SIZE_MB", 12) * MB;
const MAX_DOCUMENT_SIZE = envNumber("MAX_DOCUMENT_SIZE_MB", 25) * MB;

const IMAGE_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
const DOCUMENT_MIME = new Set([
  "application/zip",
  "application/x-zip-compressed",
  "application/pdf",
  "text/plain",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
]);

const IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp"]);
const DOCUMENT_EXTENSIONS = new Set([
  "zip",
  "pdf",
  "txt",
  "doc",
  "docx",
  "ppt",
  "pptx",
  "xls",
  "xlsx",
]);

type FileKind = "image" | "document";

function extensionOf(fileName: string) {
  const clean = fileName.split(/[\\/]/).pop() || "";
  const dot = clean.lastIndexOf(".");
  return dot > 0 ? clean.slice(dot + 1).toLowerCase() : "";
}

/**
 * Nama file tidak pernah dipakai sebagai path. Buang direktori, karakter
 * kontrol, dan karakter yang berbahaya di filesystem/header.
 */
export function sanitizeFileName(rawName: string) {
  const base = (rawName.split(/[\\/]/).pop() || "file")
    .replace(/[\u0000-\u001f\u007f<>:"|?*]/g, "_")
    .replace(/\s+/g, " ")
    .replace(/^\.+/, "")
    .trim()
    .slice(0, 180);
  return base || "file";
}

function validateFile(input: {
  fileName: string;
  mimeType: string;
  size: number;
}): FileKind {
  const mime = input.mimeType.toLowerCase().split(";")[0].trim();
  const ext = extensionOf(input.fileName);

  if (IMAGE_MIME.has(mime)) {
    if (!IMAGE_EXTENSIONS.has(ext)) {
      throw new AppError("INVALID", "Ekstensi gambar tidak cocok");
    }
    if (input.size <= 0 || input.size > MAX_IMAGE_SIZE) {
      throw new AppError(
        "INVALID",
        `Ukuran gambar melebihi batas ${Math.round(MAX_IMAGE_SIZE / MB)} MB`,
      );
    }
    return "image";
  }

  if (DOCUMENT_MIME.has(mime)) {
    if (!DOCUMENT_EXTENSIONS.has(ext)) {
      throw new AppError("INVALID", "Ekstensi dokumen tidak cocok");
    }
    if (input.size <= 0 || input.size > MAX_DOCUMENT_SIZE) {
      throw new AppError(
        "INVALID",
        `Ukuran dokumen melebihi batas ${Math.round(MAX_DOCUMENT_SIZE / MB)} MB`,
      );
    }
    return "document";
  }

  throw new AppError(
    "INVALID",
    "Tipe file tidak diizinkan. Gunakan gambar JPG/PNG/WebP atau dokumen ZIP/PDF/DOC/XLS/PPT/TXT.",
  );
}

async function resolveFileAccess(
  ctx: QueryCtx | MutationCtx,
  actor: Actor,
  file: Doc<"files">,
) {
  if (isAdmin(actor) || file.ownerId === actor._id) return;
  if (actor.role === "GURU") {
    if (!file.classId) {
      throw new AppError("FORBIDDEN", "Anda tidak memiliki akses ke file ini");
    }
    await requireClassManageAccess(ctx, actor, file.classId);
    return;
  }
  throw new AppError("FORBIDDEN", "Anda tidak memiliki akses ke file ini");
}

async function resolveSubmissionContext(
  ctx: QueryCtx | MutationCtx,
  actor: Actor,
  submissionId: Id<"submissions">,
) {
  const submission = await ctx.db.get("submissions", submissionId);
  if (!submission || submission.isDeleted) {
    throw new AppError("NOT_FOUND", "Submission tidak ditemukan");
  }
  const assignment = await ctx.db.get("assignments", submission.assignmentId);
  if (!assignment) throw new AppError("NOT_FOUND", "Tugas tidak ditemukan");
  const cls = await ctx.db.get("classes", assignment.classId);
  if (!cls) throw new AppError("NOT_FOUND", "Kelas tidak ditemukan");

  if (isAdmin(actor)) return { submission, assignment, cls };
  if (actor.role === "GURU") {
    if (cls.teacherId !== actor._id) {
      throw new AppError("FORBIDDEN", "Submission ini bukan dari kelas Anda");
    }
    return { submission, assignment, cls };
  }
  if (submission.studentId !== actor._id) {
    throw new AppError("FORBIDDEN", "Submission ini bukan milik Anda");
  }
  await requireEnrollment(ctx, cls._id, actor._id);
  return { submission, assignment, cls };
}

export const generateUploadUrl = mutation({
  args: {
    token: v.optional(v.string()),
    kind: v.union(v.literal("image"), v.literal("document")),
  },
  handler: async (ctx, args) => {
    await requireActor(ctx, args.token);
    if (args.kind !== "image" && args.kind !== "document") {
      throw new AppError("INVALID", "Jenis upload tidak valid");
    }
    return await ctx.storage.generateUploadUrl();
  },
});

/**
 * Menyimpan metadata setelah upload langsung ke Convex Storage.
 * Ukuran dan MIME diambil dari metadata storage (tidak percaya client).
 */
export const registerFile = mutation({
  args: {
    token: v.optional(v.string()),
    storageId: v.id("_storage"),
    fileName: v.string(),
    mimeType: v.string(),
    originalSize: v.number(),
    compressedSize: v.number(),
    assignmentId: v.optional(v.id("assignments")),
    submissionId: v.optional(v.id("submissions")),
  },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx, args.token);

    const existing = await ctx.db
      .query("files")
      .withIndex("by_storageId", (q) => q.eq("storageId", args.storageId))
      .first();
    if (existing) {
      if (existing.ownerId !== actor._id) {
        throw new AppError("FORBIDDEN", "File ini sudah terdaftar oleh pengguna lain");
      }
      return { id: existing._id, alreadyRegistered: true };
    }

    const stored = await ctx.db.system.get("_storage", args.storageId);
    if (!stored) {
      throw new AppError("NOT_FOUND", "File hasil upload tidak ditemukan");
    }

    const actualMime = stored.contentType || args.mimeType || "";
    const actualSize = stored.size;
    const fileName = sanitizeFileName(args.fileName);
    validateFile({ fileName, mimeType: actualMime, size: actualSize });

    if (args.originalSize < 0 || args.originalSize > MAX_DOCUMENT_SIZE * 4) {
      throw new AppError("INVALID", "Ukuran asli file tidak valid");
    }

    let assignmentId = args.assignmentId;
    let submissionId = args.submissionId;
    let classId: Id<"classes"> | undefined;

    if (submissionId) {
      const context = await resolveSubmissionContext(ctx, actor, submissionId);
      if (assignmentId && assignmentId !== context.assignment._id) {
        throw new AppError("INVALID", "Submission tidak cocok dengan tugas");
      }
      assignmentId = context.assignment._id;
      classId = context.cls._id;
    } else if (assignmentId) {
      const { cls } = await requireAssignmentAccess(ctx, actor, assignmentId);
      classId = cls._id;
    }

    const now = Date.now();
    const id = await ctx.db.insert("files", {
      storageId: args.storageId,
      fileName,
      mimeType: actualMime,
      size: Math.max(0, Math.round(args.originalSize)),
      compressedSize: actualSize,
      ownerId: actor._id,
      assignmentId,
      submissionId,
      classId,
      createdAt: now,
      isDeleted: false,
    });

    return { id, alreadyRegistered: false };
  },
});

/** Hapus storage orphan bila penyimpanan metadata gagal. */
export const discardUpload = mutation({
  args: {
    token: v.optional(v.string()),
    storageId: v.id("_storage"),
  },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx, args.token);
    const existing = await ctx.db
      .query("files")
      .withIndex("by_storageId", (q) => q.eq("storageId", args.storageId))
      .first();
    if (existing) {
      if (existing.ownerId !== actor._id) {
        throw new AppError("FORBIDDEN", "File ini bukan milik Anda");
      }
      return { deleted: false, reason: "metadata-exists" as const };
    }
    await ctx.storage.delete(args.storageId);
    return { deleted: true };
  },
});

export const getFileUrl = query({
  args: {
    token: v.optional(v.string()),
    fileId: v.id("files"),
  },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx, args.token);
    const file = await ctx.db.get("files", args.fileId);
    if (!file || file.isDeleted) {
      throw new AppError("NOT_FOUND", "File tidak ditemukan");
    }
    await resolveFileAccess(ctx, actor, file);
    const url = await ctx.storage.getUrl(file.storageId);
    if (!url) throw new AppError("NOT_FOUND", "File sudah tidak tersedia di storage");
    return {
      url,
      fileName: file.fileName,
      mimeType: file.mimeType,
      size: file.compressedSize,
    };
  },
});

export const listBySubmission = query({
  args: {
    token: v.optional(v.string()),
    submissionId: v.id("submissions"),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx, args.token);
    await resolveSubmissionContext(ctx, actor, args.submissionId);

    const result = await ctx.db
      .query("files")
      .withIndex("by_submissionId_and_isDeleted", (q) =>
        q.eq("submissionId", args.submissionId).eq("isDeleted", false),
      )
      .order("desc")
      .paginate({
        ...args.paginationOpts,
        maximumRowsRead: Math.min(args.paginationOpts.maximumRowsRead ?? 200, 200),
      });

    return {
      ...result,
      page: result.page.map((file) => ({
        id: file._id,
        fileName: file.fileName,
        mimeType: file.mimeType,
        size: file.size,
        compressedSize: file.compressedSize,
        ownerId: file.ownerId,
        createdAt: file.createdAt,
      })),
    };
  },
});

export const listMine = query({
  args: {
    token: v.optional(v.string()),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx, args.token);
    const result = await ctx.db
      .query("files")
      .withIndex("by_ownerId_and_isDeleted", (q) =>
        q.eq("ownerId", actor._id).eq("isDeleted", false),
      )
      .order("desc")
      .paginate(args.paginationOpts);

    return {
      ...result,
      page: result.page.map((file) => ({
        id: file._id,
        fileName: file.fileName,
        mimeType: file.mimeType,
        size: file.size,
        compressedSize: file.compressedSize,
        assignmentId: file.assignmentId,
        submissionId: file.submissionId,
        createdAt: file.createdAt,
      })),
    };
  },
});

/** Admin: daftar file dengan pagination, termasuk yang sudah di-soft-delete. */
export const listForAdmin = query({
  args: {
    token: v.optional(v.string()),
    includeDeleted: v.optional(v.boolean()),
    assignmentId: v.optional(v.id("assignments")),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx, args.token);
    assertRole(actor, ["SUPER_ADMIN"]);

    const query = args.assignmentId
      ? ctx.db
          .query("files")
          .withIndex("by_assignmentId_and_isDeleted", (q) =>
            q
              .eq("assignmentId", args.assignmentId!)
              .eq("isDeleted", args.includeDeleted ? true : false),
          )
      : ctx.db
          .query("files")
          .withIndex("by_isDeleted_and_createdAt", (q) =>
            q.eq("isDeleted", args.includeDeleted ? true : false),
          );

    const result = await query.order("desc").paginate(args.paginationOpts);
    const owners = await Promise.all(
      result.page.map((file) => ctx.db.get("users", file.ownerId)),
    );

    return {
      ...result,
      page: result.page.map((file, index) => ({
        id: file._id,
        fileName: file.fileName,
        mimeType: file.mimeType,
        size: file.size,
        compressedSize: file.compressedSize,
        ownerId: file.ownerId,
        ownerName: owners[index]?.fullName ?? "-",
        ownerNis: owners[index]?.identifier ?? "-",
        assignmentId: file.assignmentId,
        submissionId: file.submissionId,
        createdAt: file.createdAt,
        isDeleted: file.isDeleted,
        deletedAt: file.deletedAt,
        deleteReason: file.deleteReason,
      })),
    };
  },
});

/** Soft delete: metadata tetap ada untuk audit, file storage belum dihapus. */
export const softDeleteFile = mutation({
  args: {
    token: v.optional(v.string()),
    fileId: v.id("files"),
    reason: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx, args.token);
    const file = await ctx.db.get("files", args.fileId);
    if (!file) throw new AppError("NOT_FOUND", "File tidak ditemukan");
    await resolveFileAccess(ctx, actor, file);

    if (file.isDeleted) return { ok: true, alreadyDeleted: true };

    const reason = (args.reason || "").trim().slice(0, 300) || "Dihapus oleh pengguna";
    await ctx.db.patch("files", file._id, {
      isDeleted: true,
      deletedAt: Date.now(),
      deletedBy: actor._id,
      deleteReason: reason,
    });
    await writeAuditLog(ctx, actor, {
      action: "file.soft_delete",
      targetType: "files",
      targetId: file._id,
      reason,
      metadata: { fileName: file.fileName, ownerId: file.ownerId },
    });
    return { ok: true, alreadyDeleted: false };
  },
});

/**
 * Hapus permanen: hanya admin, hanya untuk file yang sudah soft-deleted.
 * Menghapus metadata dan binary storage dalam satu mutation.
 */
export const purgeFile = mutation({
  args: {
    token: v.optional(v.string()),
    fileId: v.id("files"),
    reason: v.string(),
    confirm: v.literal("PURGE_FILE"),
  },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx, args.token);
    assertRole(actor, ["SUPER_ADMIN"]);
    const file = await ctx.db.get("files", args.fileId);
    if (!file) throw new AppError("NOT_FOUND", "File tidak ditemukan");
    if (!file.isDeleted) {
      throw new AppError("INVALID", "Soft-delete file terlebih dahulu sebelum purge");
    }

    try {
      await ctx.storage.delete(file.storageId);
    } catch {
      // File mungkin sudah hilang; record tetap dibersihkan di bawah.
    }
    await ctx.db.delete("files", file._id);
    await writeAuditLog(ctx, actor, {
      action: "file.purge",
      targetType: "files",
      targetId: file._id,
      reason: args.reason.trim().slice(0, 300),
      metadata: { fileName: file.fileName, ownerId: file.ownerId },
    });
    return { ok: true };
  },
});
