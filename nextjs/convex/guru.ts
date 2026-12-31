import { v } from "convex/values";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { assertRole, requireActor, requireClassManageAccess } from "./lib/auth";
import { hashPassword } from "./lib/password";

// ---------------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------------

function extractYouTubeId(url?: string | null) {
  if (!url) return undefined;
  const m = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/,
  );
  return m ? m[1] : undefined;
}

async function requireTeacher(ctx: QueryCtx | MutationCtx, token: string) {
  const teacher = await requireActor(ctx, token);
  assertRole(teacher, ["GURU"]);
  return teacher;
}

function sortByOrder<T extends { orderIndex: number; _creationTime: number }>(rows: T[]) {
  return rows.sort(
    (a, b) => a.orderIndex - b.orderIndex || a._creationTime - b._creationTime,
  );
}

// ---------------------------------------------------------------------------
// Query: bootstrap data untuk tampilan GURU
// ---------------------------------------------------------------------------

export const bootstrap = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const teacher = await requireTeacher(ctx, args.token);
    const classes = await ctx.db.query("classes").withIndex("by_teacherId", (q) => q.eq("teacherId", teacher._id)).order("asc").collect();
    const result: any[] = [];

    for (const c of classes) {
      const enrollments = await ctx.db
        .query("enrollments")
        .withIndex("by_classId", (q) => q.eq("classId", c._id))
        .collect();

      const students: any[] = [];
      for (const e of enrollments) {
        const u = await ctx.db.get("users", e.studentId);
        if (!u) continue;
        students.push({
          id: u._id,
          nis: u.identifier,
          name: u.fullName,
          active: e.status === "ACTIVE",
          scores: {} as Record<string, number | null>,
        });
      }
      students.sort((a, b) => a.name.localeCompare(b.name));

      const scoreByStudent = new Map<string, Record<string, number | null>>();
      for (const s of students) scoreByStudent.set(s.id, s.scores);

      const grades = await ctx.db
        .query("grades")
        .withIndex("by_classId", (q) => q.eq("classId", c._id))
        .collect();
      for (const g of grades) {
        const scores = scoreByStudent.get(g.studentId);
        if (scores) scores[g.component] = g.score ?? null;
      }

      const materialDocs = await ctx.db
        .query("materials")
        .withIndex("by_classId", (q) => q.eq("classId", c._id))
        .collect();

      const materials = sortByOrder(materialDocs).map((m) => ({
        id: m._id,
        title: m.title,
        description: m.description ?? "",
        photoUrl: m.photoUrl ?? "",
        youtubeUrl: m.youtubeUrl ?? "",
        published: m.isPublished,
        contentType: m.contentType || "CHAPTER",
        parentMaterialId: m.parentMaterialId,
        prerequisiteAssignmentId: m.prerequisiteAssignmentId,
        prerequisiteQuizId: m.prerequisiteQuizId,
      }));

      const assignmentDocs = await ctx.db
        .query("assignments")
        .withIndex("by_classId", (q) => q.eq("classId", c._id))
        .order("asc")
        .collect();

      const assignments: any[] = [];
      for (const a of assignmentDocs) {
        const submissions = await ctx.db
          .query("submissions")
          .withIndex("by_assignmentId_and_studentId", (q) =>
            q.eq("assignmentId", a._id),
          )
          .collect();
        const activeSubmissions = submissions.filter((submission) => !submission.isDeleted);
        assignments.push({
          id: a._id,
          title: a.title,
          instruction: a.instruction ?? "",
          deadline: new Date(a.deadline).toISOString().slice(0, 10),
          submitted: activeSubmissions.length,
          status: a.status === "PUBLISHED" ? "Published" : a.status,
          materialId: a.materialId,
        });
      }

      const quizDocs = await ctx.db.query("quizzes").withIndex("by_classId", (q) => q.eq("classId", c._id)).order("asc").collect();
      const quizzes = quizDocs.map((quiz) => ({
        id: quiz._id,
        title: quiz.title,
        description: quiz.description || "",
        questionCount: quiz.questions.length,
        isPublished: quiz.isPublished,
        materialId: quiz.materialId,
      }));

      result.push({
        id: c._id,
        name: c.name,
        subject: c.subject,
        term: c.academicTerm || "-",
        students,
        materials,
        assignments,
        quizzes,
      });
    }

    return { classes: result };
  },
});

// ---------------------------------------------------------------------------
// Mutations dari GURU
// ---------------------------------------------------------------------------

export const createClass = mutation({
  args: {
    token: v.string(),
    name: v.string(),
    subject: v.string(),
    term: v.optional(v.string()),
  },
  handler: async (ctx, input) => {
    const teacher = await requireTeacher(ctx, input.token);
    const now = Date.now();
    const classId = await ctx.db.insert("classes", {
      teacherId: teacher._id,
      name: input.name,
      subject: input.subject,
      academicTerm: input.term || "2026/2027 • Ganjil",
      createdAt: now,
      updatedAt: now,
    });

    return { id: classId };
  },
});

export const addStudent = mutation({
  args: {
    token: v.string(),
    classId: v.id("classes"),
    name: v.string(),
    nis: v.optional(v.string()),
  },
  handler: async (ctx, input) => {
    const teacher = await requireTeacher(ctx, input.token);
    await requireClassManageAccess(ctx, teacher, input.classId);

    let nis = (input.nis || "").trim();
    if (!nis) {
      // Pastikan NIS hasil generate benar-benar unik (impor massal aman).
      do {
        nis = `26${Date.now().toString().slice(-6)}${Math.floor(Math.random() * 9000 + 1000)}`;
      } while (
        await ctx.db
          .query("users")
          .withIndex("by_identifier", (q) => q.eq("identifier", nis))
          .first()
      );
    }

    let student = await ctx.db
      .query("users")
      .withIndex("by_identifier", (q) => q.eq("identifier", nis))
      .first();

    const now = Date.now();
    let initialPassword: string | undefined;
    if (!student) {
      initialPassword = Array.from(crypto.getRandomValues(new Uint8Array(20)), (byte) => byte.toString(16).padStart(2, "0")).join("");
      const studentId = await ctx.db.insert("users", {
        role: "SISWA",
        identifier: nis,
        email: `${nis}@sinbar.local`,
        passwordHash: await hashPassword(initialPassword),
        fullName: input.name,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      });
      student = await ctx.db.get("users", studentId);
    }

    const studentId = student!._id;
    const enrolled = await ctx.db
      .query("enrollments")
      .withIndex("by_classId_and_studentId", (q) =>
        q.eq("classId", input.classId).eq("studentId", studentId),
      )
      .first();
    if (!enrolled) {
      await ctx.db.insert("enrollments", {
        classId: input.classId,
        studentId,
        status: "ACTIVE",
        joinedAt: now,
      });
    }

    return { id: studentId, nis, ...(initialPassword ? { initialPassword } : {}) };
  },
});

export const addStudentsBulk = mutation({
  args: {
    token: v.string(),
    classId: v.id("classes"),
    names: v.array(v.string()),
  },
  handler: async (ctx, input) => {
    const teacher = await requireTeacher(ctx, input.token);
    await requireClassManageAccess(ctx, teacher, input.classId);

    const now = Date.now();
    let added = 0;
    const credentials: { nis: string; initialPassword: string }[] = [];
    for (const raw of input.names) {
      const name = raw.trim();
      if (!name) continue;

      let nis: string;
      let exists = true;
      do {
        nis = `26${Date.now().toString().slice(-6)}${Math.floor(Math.random() * 9000 + 1000)}`;
        exists = Boolean(
          await ctx.db
            .query("users")
            .withIndex("by_identifier", (q) => q.eq("identifier", nis))
            .first(),
        );
      } while (exists);

      const initialPassword = Array.from(crypto.getRandomValues(new Uint8Array(20)), (byte) => byte.toString(16).padStart(2, "0")).join("");
      const studentId = await ctx.db.insert("users", {
        role: "SISWA",
        identifier: nis,
        email: `${nis}@sinbar.local`,
        passwordHash: await hashPassword(initialPassword),
        fullName: name,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      });
      credentials.push({ nis, initialPassword });
      await ctx.db.insert("enrollments", {
        classId: input.classId,
        studentId,
        status: "ACTIVE",
        joinedAt: now,
      });
      added++;
    }

    return { added, credentials };
  },
});

export const toggleStudent = mutation({
  args: {
    token: v.string(),
    classId: v.id("classes"),
    studentId: v.id("users"),
  },
  handler: async (ctx, input) => {
    const teacher = await requireTeacher(ctx, input.token);
    await requireClassManageAccess(ctx, teacher, input.classId);
    const enrollment = await ctx.db
      .query("enrollments")
      .withIndex("by_classId_and_studentId", (q) =>
        q.eq("classId", input.classId).eq("studentId", input.studentId),
      )
      .first();
    if (!enrollment) throw new Error("Siswa tidak terdaftar di kelas ini");

    await ctx.db.patch("enrollments", enrollment._id, {
      status: enrollment.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
    });
    return { ok: true };
  },
});

export const addMaterial = mutation({
  args: {
    token: v.string(),
    classId: v.id("classes"),
    title: v.string(),
    description: v.string(),
    photoUrl: v.optional(v.string()),
    youtubeUrl: v.optional(v.string()),
    contentType: v.optional(v.union(v.literal("CHAPTER"), v.literal("SUBCHAPTER"))),
    parentMaterialId: v.optional(v.id("materials")),
    prerequisiteAssignmentId: v.optional(v.id("assignments")),
    prerequisiteQuizId: v.optional(v.id("quizzes")),
  },
  handler: async (ctx, input) => {
    const teacher = await requireTeacher(ctx, input.token);
    await requireClassManageAccess(ctx, teacher, input.classId);
    if (input.parentMaterialId) {
      const parent = await ctx.db.get("materials", input.parentMaterialId);
      if (!parent || parent.classId !== input.classId) throw new Error("Bab induk tidak sesuai kelas.");
    }
    const now = Date.now();

    const id = await ctx.db.insert("materials", {
      classId: input.classId,
      authorId: teacher._id,
      title: input.title,
      description: input.description,
      photoUrl: input.photoUrl || undefined,
      youtubeUrl: input.youtubeUrl || undefined,
      youtubeVideoId: extractYouTubeId(input.youtubeUrl),
      orderIndex: 0,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
      contentType: input.contentType || "CHAPTER",
      parentMaterialId: input.parentMaterialId,
      prerequisiteAssignmentId: input.prerequisiteAssignmentId,
      prerequisiteQuizId: input.prerequisiteQuizId,
    });
    return { id };
  },
});

export const deleteMaterial = mutation({
  args: { token: v.string(), materialId: v.id("materials") },
  handler: async (ctx, input) => {
    const teacher = await requireTeacher(ctx, input.token);
    const material = await ctx.db.get("materials", input.materialId);
    if (!material) throw new Error("Materi tidak ditemukan");
    await requireClassManageAccess(ctx, teacher, material.classId);
    const notes = await ctx.db
      .query("materialProgressNotes")
      .withIndex("by_materialId_and_studentId", (q) =>
        q.eq("materialId", input.materialId),
      )
      .collect();
    for (const note of notes) {
      await ctx.db.delete("materialProgressNotes", note._id);
    }
    await ctx.db.delete("materials", input.materialId);
    return { ok: true };
  },
});

export const addAssignment = mutation({
  args: {
    token: v.string(),
    classId: v.id("classes"),
    title: v.string(),
    instruction: v.optional(v.string()),
    deadline: v.optional(v.number()),
    submissionType: v.optional(v.union(v.literal("LINK"), v.literal("FILE"), v.literal("TEXT"))),
    materialId: v.optional(v.id("materials")),
  },
  handler: async (ctx, input) => {
    const teacher = await requireTeacher(ctx, input.token);
    await requireClassManageAccess(ctx, teacher, input.classId);
    if (input.materialId) {
      const material = await ctx.db.get("materials", input.materialId);
      if (!material || material.classId !== input.classId) throw new Error("Materi terkait tidak sesuai kelas.");
    }
    const now = Date.now();

    const id = await ctx.db.insert("assignments", {
      classId: input.classId,
      createdById: teacher._id,
      title: input.title,
      instruction: input.instruction || input.title,
      submissionType: input.submissionType || "LINK",
      deadline: input.deadline || now + 7 * 24 * 60 * 60 * 1000,
      status: "PUBLISHED",
      createdAt: now,
      updatedAt: now,
      materialId: input.materialId,
    });
    return { id };
  },
});

export const addQuiz = mutation({
  args: {
    token: v.string(),
    classId: v.id("classes"),
    title: v.string(),
    description: v.optional(v.string()),
    questions: v.array(v.object({
      id: v.string(),
      prompt: v.string(),
      options: v.array(v.string()),
      correctIndex: v.number(),
    })),
    materialId: v.optional(v.id("materials")),
  },
  handler: async (ctx, input) => {
    const teacher = await requireTeacher(ctx, input.token);
    await requireClassManageAccess(ctx, teacher, input.classId);
    if (!input.title.trim() || input.questions.length === 0 || input.questions.length > 50) {
      throw new Error("Quiz harus memiliki judul dan 1–50 soal.");
    }
    if (input.materialId) {
      const material = await ctx.db.get("materials", input.materialId);
      if (!material || material.classId !== input.classId) throw new Error("Materi terkait tidak sesuai kelas.");
    }
    for (const question of input.questions) {
      if (!question.prompt.trim() || question.options.length < 2 || question.options.length > 5 || question.correctIndex < 0 || question.correctIndex >= question.options.length) {
        throw new Error("Format soal quiz tidak valid.");
      }
    }
    const now = Date.now();
    const id = await ctx.db.insert("quizzes", {
      classId: input.classId,
      createdById: teacher._id,
      title: input.title.trim(),
      description: input.description?.trim() || undefined,
      questions: input.questions,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
      materialId: input.materialId,
    });
    return { id };
  },
});

export const saveGrades = mutation({
  args: {
    token: v.string(),
    classId: v.id("classes"),
    updates: v.array(
      v.object({
        studentId: v.id("users"),
        component: v.string(),
        score: v.union(v.number(), v.null()),
      }),
    ),
  },
  handler: async (ctx, input) => {
    const teacher = await requireTeacher(ctx, input.token);
    await requireClassManageAccess(ctx, teacher, input.classId);
    const now = Date.now();

    for (const u of input.updates) {
      const existing = await ctx.db
        .query("grades")
        .withIndex("by_classId_and_studentId_and_component", (q) =>
          q
            .eq("classId", input.classId)
            .eq("studentId", u.studentId)
            .eq("component", u.component),
        )
        .first();

      if (existing) {
        await ctx.db.patch("grades", existing._id, {
          score: u.score ?? undefined,
          gradedById: teacher._id,
          updatedAt: now,
        });
      } else {
        await ctx.db.insert("grades", {
          classId: input.classId,
          studentId: u.studentId,
          gradedById: teacher._id,
          component: u.component,
          score: u.score ?? undefined,
          updatedAt: now,
        });
      }
    }

    return { saved: input.updates.length };
  },
});
