import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { AppError, assertRole, requireActor, requireAssignmentAccess, requireEnrollment } from "./lib/auth";

const COMPONENT_LABELS: Record<string, string> = {
  tugas1: "Tugas 1",
  tugas2: "Tugas 2",
  kuis1: "Kuis 1",
  kuis2: "Kuis 2",
  praktik: "Praktik",
  uts: "UTS",
  uas: "UAS",
};

function labelComponent(component: string) {
  return COMPONENT_LABELS[component] || component;
}

function dayString(ms: number) {
  return new Date(ms).toISOString().slice(0, 10);
}

export const bootstrap = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const student = await requireActor(ctx, args.token);
    assertRole(student, ["SISWA"]);

    const enrollments = await ctx.db
      .query("enrollments")
      .withIndex("by_studentId", (q) => q.eq("studentId", student._id))
      .collect();

    const result: any[] = [];
    for (const enrollment of enrollments) {
      if (enrollment.status !== "ACTIVE") continue;
      const c = await ctx.db.get("classes", enrollment.classId);
      if (!c) continue;
      const teacher = await ctx.db.get("users", c.teacherId);

      const materialDocs = await ctx.db
        .query("materials")
        .withIndex("by_classId", (q) => q.eq("classId", c._id))
        .collect();

      const materials: any[] = [];
      for (const m of materialDocs) {
        if (!m.isPublished) continue;
        const progress = await ctx.db
          .query("materialProgressNotes")
          .withIndex("by_materialId_and_studentId", (q) =>
            q.eq("materialId", m._id).eq("studentId", student._id),
          )
          .first();
        materials.push({
          id: m._id,
          title: m.title,
          description: m.description ?? "",
          photoUrl: m.photoUrl ?? "",
          youtubeUrl: m.youtubeUrl ?? "",
          isCompleted: progress?.isCompleted ?? false,
          note: progress?.personalNote ?? "",
          contentType: m.contentType || "CHAPTER",
          parentMaterialId: m.parentMaterialId,
          prerequisiteAssignmentId: m.prerequisiteAssignmentId,
          prerequisiteQuizId: m.prerequisiteQuizId,
        });
      }
      materials.sort((a, b) => a.title.localeCompare(b.title));

      const assignmentDocs = await ctx.db
        .query("assignments")
        .withIndex("by_classId", (q) => q.eq("classId", c._id))
        .order("asc")
        .collect();

      const assignments: any[] = [];
      for (const a of assignmentDocs) {
        const submission = await ctx.db
          .query("submissions")
          .withIndex("by_assignmentId_and_studentId", (q) =>
            q.eq("assignmentId", a._id).eq("studentId", student._id),
          )
          .first();
        assignments.push({
          id: a._id,
          title: a.title,
          instruction: a.instruction ?? "",
          deadline: a.deadline ? dayString(a.deadline) : "",
          submission: submission
            ? {
                link: submission.submissionUrl ?? "",
                note: submission.note ?? "",
                updatedAt: dayString(submission.updatedAt),
          materialId: a.materialId,
              }
            : null,
        });
      }

      const gradeDocs = await ctx.db
        .query("grades")
        .withIndex("by_classId_and_studentId_and_component", (q) =>
          q.eq("classId", c._id).eq("studentId", student._id),
        )
        .collect();
      gradeDocs.sort((a, b) => a.component.localeCompare(b.component));

      const quizzes = await ctx.db.query("quizzes").withIndex("by_classId_and_isPublished", (q) => q.eq("classId", c._id).eq("isPublished", true)).take(50);

      result.push({
        id: c._id,
        name: c.name,
        subject: c.subject,
        teacher: teacher?.fullName ?? "-",
        materials,
        assignments,
        quizzes: await Promise.all(quizzes.map(async (quiz) => {
          const attempt = await ctx.db.query("quizAttempts").withIndex("by_quizId_and_studentId", (q) => q.eq("quizId", quiz._id).eq("studentId", student._id)).first();
          return { id: quiz._id, title: quiz.title, description: quiz.description || "", questions: quiz.questions, materialId: quiz.materialId, attempt: attempt ? { answers: attempt.answers, correctCount: attempt.correctCount, totalQuestions: attempt.totalQuestions, score: attempt.score, submittedAt: attempt.submittedAt } : null };
        })),
        grades: gradeDocs.map((g) => ({
          component: labelComponent(g.component),
          score: g.score ?? null,
          note: g.feedback ?? "",
        })),
      });
    }

    return {
      student: {
        id: student._id,
        nis: student.identifier,
        name: student.fullName,
      },
      classes: result,
    };
  },
});

/** Tugas Convex yang benar-benar tersedia untuk akun siswa yang sedang login. */
export const assignmentsForStudent = query({
  args: { token: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const student = await requireActor(ctx, args.token);
    assertRole(student, ["SISWA"]);
    const enrollments = await ctx.db
      .query("enrollments")
      .withIndex("by_studentId", (q) => q.eq("studentId", student._id))
      .take(100);

    const classes = await Promise.all(
      enrollments.filter((item) => item.status === "ACTIVE").map(async (enrollment) => {
        const cls = await ctx.db.get("classes", enrollment.classId);
        if (!cls) return null;
        const assignmentDocs = await ctx.db
          .query("assignments")
          .withIndex("by_classId_and_status", (q) =>
            q.eq("classId", cls._id).eq("status", "PUBLISHED"),
          )
          .take(100);
        const materialDocs = await ctx.db.query("materials").withIndex("by_classId", (q) => q.eq("classId", cls._id)).collect();
        const materials = materialDocs.filter((material) => material.isPublished).map((material) => ({
          id: material._id,
          title: material.title,
          description: material.description ?? "",
          photoUrl: material.photoUrl ?? "",
          youtubeUrl: material.youtubeUrl ?? "",
          contentType: material.contentType || "CHAPTER",
          parentMaterialId: material.parentMaterialId,
          prerequisiteAssignmentId: material.prerequisiteAssignmentId,
          prerequisiteQuizId: material.prerequisiteQuizId,
        }));
        const assignments = await Promise.all(assignmentDocs.map(async (assignment) => {
          const submission = await ctx.db
            .query("submissions")
            .withIndex("by_assignmentId_and_studentId", (q) =>
              q.eq("assignmentId", assignment._id).eq("studentId", student._id),
            )
            .first();
          const activeSubmission = submission && !submission.isDeleted ? submission : null;
          const submissionFiles = activeSubmission
            ? await ctx.db
                .query("files")
                .withIndex("by_submissionId_and_isDeleted", (q) =>
                  q.eq("submissionId", activeSubmission._id).eq("isDeleted", false),
                )
                .take(20)
            : [];
          const files = await Promise.all(submissionFiles.map(async (file) => ({
            id: file._id,
            fileName: file.fileName,
            mimeType: file.mimeType,
            compressedSize: file.compressedSize,
            url: await ctx.storage.getUrl(file.storageId),
          })));
          return {
            id: assignment._id,
            title: assignment.title,
            instruction: assignment.instruction,
            materialId: assignment.materialId,
            deadline: dayString(assignment.deadline),
            submission: activeSubmission ? {
              id: activeSubmission._id,
              link: activeSubmission.submissionUrl ?? "",
              answerText: activeSubmission.answerText ?? activeSubmission.note ?? "",
              submittedAt: activeSubmission.submittedAt,
              score: activeSubmission.score ?? null,
              feedback: activeSubmission.feedback ?? "",
              attachments: files,
            } : null,
          };
        }));
        const quizzes = await ctx.db.query("quizzes").withIndex("by_classId_and_isPublished", (q) => q.eq("classId", cls._id).eq("isPublished", true)).take(50);
        return {
          id: cls._id,
          name: cls.name,
          subject: cls.subject,
          materials,
          assignments,
          quizzes: await Promise.all(quizzes.map(async (quiz) => {
            const attempt = await ctx.db.query("quizAttempts").withIndex("by_quizId_and_studentId", (q) => q.eq("quizId", quiz._id).eq("studentId", student._id)).first();
            return { id: quiz._id, title: quiz.title, description: quiz.description || "", questions: quiz.questions, materialId: quiz.materialId, attempt: attempt ? { answers: attempt.answers, correctCount: attempt.correctCount, totalQuestions: attempt.totalQuestions, score: attempt.score, submittedAt: attempt.submittedAt } : null };
          })),
        };
      }),
    );
    return { student: { id: student._id, name: student.fullName }, classes: classes.filter(Boolean) };
  },
});

export const submitQuiz = mutation({
  args: { token: v.string(), quizId: v.id("quizzes"), answers: v.any() },
  handler: async (ctx, input) => {
    const student = await requireActor(ctx, input.token);
    assertRole(student, ["SISWA"]);
    const quiz = await ctx.db.get("quizzes", input.quizId);
    if (!quiz || !quiz.isPublished) throw new AppError("NOT_FOUND", "Quiz tidak ditemukan.");
    const cls = await ctx.db.get("classes", quiz.classId);
    if (!cls) throw new AppError("NOT_FOUND", "Kelas quiz tidak ditemukan.");
    await requireEnrollment(ctx, cls._id, student._id);
    const answers = (input.answers && typeof input.answers === "object") ? input.answers as Record<string, number> : {};
    const correctCount = quiz.questions.filter((question) => answers[question.id] === question.correctIndex).length;
    const totalQuestions = quiz.questions.length;
    const score = totalQuestions ? Math.round((correctCount / totalQuestions) * 100) : 0;
    const existing = await ctx.db.query("quizAttempts").withIndex("by_quizId_and_studentId", (q) => q.eq("quizId", quiz._id).eq("studentId", student._id)).first();
    const data = { answers, correctCount, totalQuestions, score, submittedAt: Date.now() };
    if (existing) await ctx.db.patch("quizAttempts", existing._id, data);
    else await ctx.db.insert("quizAttempts", { quizId: quiz._id, studentId: student._id, ...data });
    return data;
  },
});

export const saveProgress = mutation({
  args: {
    token: v.string(),
    materialId: v.id("materials"),
    completed: v.boolean(),
    note: v.optional(v.string()),
  },
  handler: async (ctx, input) => {
    const student = await requireActor(ctx, input.token);
    assertRole(student, ["SISWA"]);

    const now = Date.now();
    const existing = await ctx.db
      .query("materialProgressNotes")
      .withIndex("by_materialId_and_studentId", (q) =>
        q.eq("materialId", input.materialId).eq("studentId", student._id),
      )
      .first();

    const data = {
      isCompleted: input.completed,
      personalNote: input.note ?? "",
      completedAt: input.completed ? now : undefined,
      updatedAt: now,
    };

    if (existing) {
      await ctx.db.patch("materialProgressNotes", existing._id, data);
    } else {
      await ctx.db.insert("materialProgressNotes", {
        materialId: input.materialId,
        studentId: student._id,
        ...data,
      });
    }

    return { ok: true };
  },
});

export const submitAssignment = mutation({
  args: {
    token: v.optional(v.string()),
    assignmentId: v.id("assignments"),
    link: v.optional(v.string()),
    answerText: v.optional(v.string()),
    note: v.optional(v.string()),
  },
  handler: async (ctx, input) => {
    const student = await requireActor(ctx, input.token);
    assertRole(student, ["SISWA"]);
    const { assignment, cls } = await requireAssignmentAccess(ctx, student, input.assignmentId);
    await requireEnrollment(ctx, cls._id, student._id);

    const now = Date.now();
    const existing = await ctx.db
      .query("submissions")
      .withIndex("by_assignmentId_and_studentId", (q) =>
        q.eq("assignmentId", assignment._id).eq("studentId", student._id),
      )
      .first();

    if (existing?.score !== undefined) {
      throw new AppError("FORBIDDEN", "Tugas sudah dinilai. Hubungi guru jika perlu mengirim ulang.");
    }

    let submissionId;
    if (existing) {
      submissionId = existing._id;
      await ctx.db.patch("submissions", existing._id, {
        submissionUrl: input.link || undefined,
        answerText: input.answerText || undefined,
        note: input.note || input.answerText || undefined,
        isDeleted: false,
        deletedAt: undefined,
        deletedBy: undefined,
        deleteReason: undefined,
        submittedAt: now,
        updatedAt: now,
      });
    } else {
      submissionId = await ctx.db.insert("submissions", {
        assignmentId: assignment._id,
        studentId: student._id,
        submissionUrl: input.link || undefined,
        answerText: input.answerText || undefined,
        note: input.note || input.answerText || undefined,
        submittedAt: now,
        updatedAt: now,
      });
    }

    return { submissionId, updatedAt: dayString(now) };
  },
});
