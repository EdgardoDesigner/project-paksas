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
  writeAuditLog,
  type Actor,
} from "./lib/auth";

async function loadSubmissionContext(
  ctx: QueryCtx | MutationCtx,
  submission: Doc<"submissions">,
) {
  const [assignment, student] = await Promise.all([
    ctx.db.get("assignments", submission.assignmentId),
    ctx.db.get("users", submission.studentId),
  ]);
  if (!assignment) throw new AppError("NOT_FOUND", "Tugas tidak ditemukan");
  const cls = await ctx.db.get("classes", assignment.classId);
  if (!cls) throw new AppError("NOT_FOUND", "Kelas tidak ditemukan");
  return { assignment, student, cls };
}

async function requireSubmissionAccess(
  ctx: QueryCtx | MutationCtx,
  actor: Actor,
  submission: Doc<"submissions">,
) {
  const context = await loadSubmissionContext(ctx, submission);
  if (isAdmin(actor)) return context;
  if (actor.role === "GURU") {
    if (context.cls.teacherId !== actor._id) {
      throw new AppError("FORBIDDEN", "Submission ini bukan dari kelas Anda");
    }
    return context;
  }
  if (submission.studentId !== actor._id) {
    throw new AppError("FORBIDDEN", "Submission ini bukan milik Anda");
  }
  return context;
}

export const list = query({
  args: {
    token: v.optional(v.string()),
    paginationOpts: paginationOptsValidator,
    assignmentId: v.optional(v.id("assignments")),
    classId: v.optional(v.id("classes")),
    studentId: v.optional(v.id("users")),
    includeDeleted: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx, args.token);
    const includeDeleted = Boolean(args.includeDeleted);

    if (includeDeleted || args.includeDeleted) {
      assertRole(actor, ["SUPER_ADMIN"]);
    }

    let studentId = args.studentId;
    if (actor.role === "SISWA") {
      studentId = actor._id;
    } else if (actor.role === "GURU") {
      if (!args.classId) {
        throw new AppError("INVALID", "Guru harus memilih kelas");
      }
      await requireClassManageAccess(ctx, actor, args.classId);
    }

    let submissionQuery;
    if (includeDeleted) {
      submissionQuery = ctx.db.query("submissions").withIndex("by_submittedAt");
    } else if (args.assignmentId) {
      submissionQuery = ctx.db
        .query("submissions")
        .withIndex("by_assignmentId_and_isDeleted", (q) =>
          q.eq("assignmentId", args.assignmentId!).eq("isDeleted", false),
        );
    } else if (studentId) {
      submissionQuery = ctx.db
        .query("submissions")
        .withIndex("by_studentId_and_isDeleted", (q) =>
          q.eq("studentId", studentId!).eq("isDeleted", false),
        );
    } else {
      submissionQuery = ctx.db
        .query("submissions")
        .withIndex("by_isDeleted_and_submittedAt", (q) => q.eq("isDeleted", false));
    }

    const result = await submissionQuery.order("desc").paginate({
      ...args.paginationOpts,
      maximumRowsRead: Math.min(args.paginationOpts.maximumRowsRead ?? 100, 200),
    });

    const filtered = args.assignmentId
      ? result.page.filter((submission) => includeDeleted || submission.isDeleted !== true)
      : result.page.filter(
          (submission) =>
            (!args.assignmentId || submission.assignmentId === args.assignmentId) &&
            (!includeDeleted || includeDeleted),
        );

    const rows = await Promise.all(
      filtered.map(async (submission) => {
        const { assignment, student, cls } = await loadSubmissionContext(ctx, submission);
        return {
          id: submission._id,
          assignmentId: assignment._id,
          assignmentTitle: assignment.title,
          classId: cls._id,
          className: cls.name,
          studentId: submission.studentId,
          studentName: student?.fullName ?? "-",
          studentNis: student?.identifier ?? "-",
          notePreview: (submission.note ?? "").slice(0, 180),
          submittedAt: submission.submittedAt,
          updatedAt: submission.updatedAt,
          isDeleted: submission.isDeleted === true,
          deletedAt: submission.deletedAt,
          deleteReason: submission.deleteReason,
          score: submission.score,
        };
      }),
    );

    // Filter kelas dilakukan setelah join; jumlah baris tetap dibatasi page.
    const page = args.classId
      ? rows.filter((row) => row.classId === args.classId)
      : rows;

    return { ...result, page };
  },
});

/** Daftar semua siswa dan status pengumpulan untuk satu tugas milik guru. */
export const reviewAssignment = query({
  args: {
    token: v.optional(v.string()),
    assignmentId: v.id("assignments"),
  },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx, args.token);
    assertRole(actor, ["GURU", "SUPER_ADMIN"]);
    const { assignment, cls } = await requireAssignmentAccess(
      ctx,
      actor,
      args.assignmentId,
    );
    const enrollments = await ctx.db
      .query("enrollments")
      .withIndex("by_classId", (q) => q.eq("classId", cls._id))
      .take(200);

    const students = await Promise.all(
      enrollments
        .filter((enrollment) => enrollment.status === "ACTIVE")
        .map(async (enrollment) => {
          const [student, submission] = await Promise.all([
            ctx.db.get("users", enrollment.studentId),
            ctx.db
              .query("submissions")
              .withIndex("by_assignmentId_and_studentId", (q) =>
                q.eq("assignmentId", assignment._id).eq("studentId", enrollment.studentId),
              )
              .first(),
          ]);
          const activeSubmission = submission && !submission.isDeleted ? submission : null;
          return {
            studentId: enrollment.studentId,
            studentName: student?.fullName ?? "Siswa",
            studentNis: student?.identifier ?? "-",
            submissionId: activeSubmission?._id ?? null,
            submittedAt: activeSubmission?.submittedAt ?? null,
            score: activeSubmission?.score ?? null,
            feedback: activeSubmission?.feedback ?? "",
            status: !activeSubmission
              ? "NOT_SUBMITTED"
              : typeof activeSubmission.score === "number"
                ? "GRADED"
                : "SUBMITTED",
          };
        }),
    );

    return {
      assignment: {
        id: assignment._id,
        title: assignment.title,
        instruction: assignment.instruction,
        deadline: assignment.deadline,
        status: assignment.status,
      },
      class: { id: cls._id, name: cls.name, subject: cls.subject },
      students: students.sort((a, b) => a.studentName.localeCompare(b.studentName)),
    };
  },
});

export const detail = query({
  args: {
    token: v.optional(v.string()),
    submissionId: v.id("submissions"),
  },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx, args.token);
    const submission = await ctx.db.get("submissions", args.submissionId);
    if (!submission) throw new AppError("NOT_FOUND", "Submission tidak ditemukan");
    if (submission.isDeleted) {
      assertRole(actor, ["SUPER_ADMIN", "GURU"]);
    }
    const { assignment, student, cls } = await requireSubmissionAccess(
      ctx,
      actor,
      submission,
    );

    const files = await ctx.db
      .query("files")
      .withIndex("by_submissionId_and_isDeleted", (q) =>
        q.eq("submissionId", submission._id).eq("isDeleted", false),
      )
      .take(50);

    return {
      id: submission._id,
      assignmentId: assignment._id,
      assignmentTitle: assignment.title,
      classId: cls._id,
      className: cls.name,
      studentId: submission.studentId,
      studentName: student?.fullName ?? "-",
      studentNis: student?.identifier ?? "-",
      link: submission.submissionUrl ?? "",
      answerText: submission.answerText ?? "",
      note: submission.note ?? "",
      submittedAt: submission.submittedAt,
      updatedAt: submission.updatedAt,
      isDeleted: submission.isDeleted === true,
      deletedAt: submission.deletedAt,
      deleteReason: submission.deleteReason,
      score: submission.score,
      feedback: submission.feedback ?? "",
      gradedAt: submission.gradedAt ?? null,
      files: files.map((file) => ({
        id: file._id,
        fileName: file.fileName,
        mimeType: file.mimeType,
        size: file.size,
        compressedSize: file.compressedSize,
        createdAt: file.createdAt,
      })),
    };
  },
});

/** Guru menyimpan nilai dan umpan balik untuk satu hasil pengumpulan. */
export const grade = mutation({
  args: {
    token: v.optional(v.string()),
    submissionId: v.id("submissions"),
    score: v.number(),
    feedback: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx, args.token);
    assertRole(actor, ["GURU", "SUPER_ADMIN"]);
    const submission = await ctx.db.get("submissions", args.submissionId);
    if (!submission || submission.isDeleted) {
      throw new AppError("NOT_FOUND", "Pengumpulan tidak ditemukan");
    }
    const { assignment, cls } = await requireSubmissionAccess(ctx, actor, submission);
    if (!Number.isFinite(args.score) || args.score < 0 || args.score > 100) {
      throw new AppError("INVALID", "Nilai harus berada pada rentang 0–100");
    }
    const feedback = (args.feedback ?? "").trim();
    if (feedback.length > 2000) {
      throw new AppError("INVALID", "Umpan balik maksimal 2.000 karakter");
    }

    const now = Date.now();
    await ctx.db.patch("submissions", submission._id, {
      score: Math.round(args.score * 100) / 100,
      feedback: feedback || undefined,
      gradedById: actor._id,
      gradedAt: now,
    });
    await writeAuditLog(ctx, actor, {
      action: "submission.grade",
      targetType: "submissions",
      targetId: submission._id,
      metadata: {
        assignmentId: assignment._id,
        classId: cls._id,
        studentId: submission.studentId,
        score: Math.round(args.score * 100) / 100,
      },
    });
    return { ok: true, score: Math.round(args.score * 100) / 100, gradedAt: now };
  },
});

/** Soft delete submission + file-file di dalamnya. Siswa tidak diizinkan. */
export const softDelete = mutation({
  args: {
    token: v.optional(v.string()),
    submissionId: v.id("submissions"),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx, args.token);
    assertRole(actor, ["SUPER_ADMIN", "GURU"]);

    const submission = await ctx.db.get("submissions", args.submissionId);
    if (!submission) throw new AppError("NOT_FOUND", "Submission tidak ditemukan");
    await requireSubmissionAccess(ctx, actor, submission);

    if (submission.isDeleted) return { ok: true, alreadyDeleted: true };

    const reason = args.reason.trim().slice(0, 300);
    if (reason.length < 3) {
      throw new AppError("INVALID", "Alasan penghapusan wajib diisi (min. 3 karakter)");
    }

    const now = Date.now();
    await ctx.db.patch("submissions", submission._id, {
      isDeleted: true,
      deletedAt: now,
      deletedBy: actor._id,
      deleteReason: reason,
    });

    const files = await ctx.db
      .query("files")
      .withIndex("by_submissionId", (q) => q.eq("submissionId", submission._id))
      .take(100);
    let deletedFiles = 0;
    for (const file of files) {
      if (file.isDeleted) continue;
      await ctx.db.patch("files", file._id, {
        isDeleted: true,
        deletedAt: now,
        deletedBy: actor._id,
        deleteReason: reason,
      });
      deletedFiles++;
    }

    await ctx.db.insert("auditLogs", {
      actorId: actor._id,
      action: "submission.soft_delete",
      targetType: "submissions",
      targetId: submission._id,
      reason,
      metadata: {
        assignmentId: submission.assignmentId,
        studentId: submission.studentId,
        deletedFiles,
      },
      createdAt: now,
    });

    return { ok: true, alreadyDeleted: false, deletedFiles };
  },
});

export const restore = mutation({
  args: {
    token: v.optional(v.string()),
    submissionId: v.id("submissions"),
    reason: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx, args.token);
    assertRole(actor, ["SUPER_ADMIN"]);
    const submission = await ctx.db.get("submissions", args.submissionId);
    if (!submission) throw new AppError("NOT_FOUND", "Submission tidak ditemukan");
    if (!submission.isDeleted) return { ok: true, alreadyActive: true };

    await ctx.db.patch("submissions", submission._id, {
      isDeleted: false,
      deletedAt: undefined,
      deletedBy: undefined,
      deleteReason: undefined,
    });
    await ctx.db.insert("auditLogs", {
      actorId: actor._id,
      action: "submission.restore",
      targetType: "submissions",
      targetId: submission._id,
      reason: args.reason?.slice(0, 300),
      createdAt: Date.now(),
    });
    return { ok: true, alreadyActive: false };
  },
});

/**
 * Hapus permanen submission beserta file storage-nya. Hanya admin dan hanya
 * setelah soft delete. Tidak dipanggil otomatis oleh UI kecuali admin memilih
 * purge dengan konfirmasi eksplisit.
 */
export const purge = mutation({
  args: {
    token: v.optional(v.string()),
    submissionId: v.id("submissions"),
    reason: v.string(),
    confirm: v.literal("PURGE_SUBMISSION"),
  },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx, args.token);
    assertRole(actor, ["SUPER_ADMIN"]);
    const submission = await ctx.db.get("submissions", args.submissionId);
    if (!submission) throw new AppError("NOT_FOUND", "Submission tidak ditemukan");
    if (!submission.isDeleted) {
      throw new AppError("INVALID", "Soft-delete submission terlebih dahulu");
    }

    const files = await ctx.db
      .query("files")
      .withIndex("by_submissionId", (q) => q.eq("submissionId", submission._id))
      .take(200);
    for (const file of files) {
      try {
        await ctx.storage.delete(file.storageId);
      } catch {
        // Abaikan file yang sudah tidak ada di storage.
      }
      await ctx.db.delete("files", file._id);
    }

    await ctx.db.delete("submissions", submission._id);
    await ctx.db.insert("auditLogs", {
      actorId: actor._id,
      action: "submission.purge",
      targetType: "submissions",
      targetId: submission._id,
      reason: args.reason.trim().slice(0, 300),
      metadata: {
        assignmentId: submission.assignmentId,
        studentId: submission.studentId,
        filesDeleted: files.length,
      },
      createdAt: Date.now(),
    });

    return { ok: true, filesDeleted: files.length };
  },
});

/** Opsi filter untuk halaman admin, dibatasi per kelas. */
export const assignmentOptions = query({
  args: {
    token: v.optional(v.string()),
    classId: v.optional(v.id("classes")),
  },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx, args.token);
    if (actor.role === "GURU") {
      if (!args.classId) throw new AppError("INVALID", "Pilih kelas terlebih dahulu");
      await requireClassManageAccess(ctx, actor, args.classId);
    } else if (!isAdmin(actor)) {
      throw new AppError("FORBIDDEN", "Tidak diizinkan");
    }

    if (!args.classId) return [];
    const assignments = await ctx.db
      .query("assignments")
      .withIndex("by_classId", (q) => q.eq("classId", args.classId!))
      .take(200);
    return assignments.map((assignment) => ({
      id: assignment._id,
      title: assignment.title,
      status: assignment.status,
    }));
  },
});

export const classOptions = query({
  args: { token: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx, args.token);
    let classes: Doc<"classes">[];
    if (isAdmin(actor)) {
      classes = await ctx.db.query("classes").take(200);
    } else if (actor.role === "GURU") {
      classes = await ctx.db
        .query("classes")
        .withIndex("by_teacherId", (q) => q.eq("teacherId", actor._id))
        .take(200);
    } else {
      throw new AppError("FORBIDDEN", "Tidak diizinkan");
    }
    return classes.map((cls) => ({
      id: cls._id,
      name: cls.name,
      subject: cls.subject,
    }));
  },
});
