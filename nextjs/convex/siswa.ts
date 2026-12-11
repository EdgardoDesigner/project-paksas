import { v } from "convex/values";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";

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

async function getDemoStudent(ctx: QueryCtx | MutationCtx) {
  const student = await ctx.db
    .query("users")
    .withIndex("by_role", (q) => q.eq("role", "SISWA"))
    .first();
  if (!student) throw new Error("Belum ada user SISWA di database");
  return student;
}

export const bootstrap = query({
  args: { studentId: v.optional(v.id("users")) },
  handler: async (ctx, args) => {
    const student = args.studentId
      ? (await ctx.db.get("users", args.studentId)) || (await getDemoStudent(ctx))
      : await getDemoStudent(ctx);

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

      result.push({
        id: c._id,
        name: c.name,
        subject: c.subject,
        teacher: teacher?.fullName ?? "-",
        materials,
        assignments,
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

export const saveProgress = mutation({
  args: {
    studentId: v.optional(v.id("users")),
    materialId: v.id("materials"),
    completed: v.boolean(),
    note: v.optional(v.string()),
  },
  handler: async (ctx, input) => {
    const student = input.studentId
      ? (await ctx.db.get("users", input.studentId)) || (await getDemoStudent(ctx))
      : await getDemoStudent(ctx);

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
    studentId: v.optional(v.id("users")),
    assignmentId: v.id("assignments"),
    link: v.optional(v.string()),
    note: v.optional(v.string()),
  },
  handler: async (ctx, input) => {
    const student = input.studentId
      ? (await ctx.db.get("users", input.studentId)) || (await getDemoStudent(ctx))
      : await getDemoStudent(ctx);

    const now = Date.now();
    const existing = await ctx.db
      .query("submissions")
      .withIndex("by_assignmentId_and_studentId", (q) =>
        q.eq("assignmentId", input.assignmentId).eq("studentId", student._id),
      )
      .first();

    if (existing) {
      await ctx.db.patch("submissions", existing._id, {
        submissionUrl: input.link || undefined,
        note: input.note || undefined,
        updatedAt: now,
      });
    } else {
      await ctx.db.insert("submissions", {
        assignmentId: input.assignmentId,
        studentId: student._id,
        submissionUrl: input.link || undefined,
        note: input.note || undefined,
        submittedAt: now,
        updatedAt: now,
      });
    }

    return { updatedAt: dayString(now) };
  },
});
