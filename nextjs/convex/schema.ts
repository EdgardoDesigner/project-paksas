import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

const role = v.union(
  v.literal("SUPER_ADMIN"),
  v.literal("GURU"),
  v.literal("SISWA"),
);

const enrollmentStatus = v.union(v.literal("ACTIVE"), v.literal("INACTIVE"));
const assignmentStatus = v.union(
  v.literal("DRAFT"),
  v.literal("PUBLISHED"),
  v.literal("CLOSED"),
);
const submissionType = v.union(
  v.literal("LINK"),
  v.literal("FILE"),
  v.literal("TEXT"),
);

export default defineSchema({
  /** Sesi login. Token disimpan sebagai HttpOnly cookie, bukan localStorage. */
  sessions: defineTable({
    token: v.string(),
    userId: v.id("users"),
    createdAt: v.number(),
    expiresAt: v.number(),
    userAgent: v.optional(v.string()),
  })
    .index("by_token", ["token"])
    .index("by_userId", ["userId"])
    .index("by_expiresAt", ["expiresAt"]),

  users: defineTable({
    role,
    identifier: v.string(),
    email: v.string(),
    passwordHash: v.string(),
    fullName: v.string(),
    isActive: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_identifier", ["identifier"])
    .index("by_email", ["email"])
    .index("by_role", ["role"]),

  classes: defineTable({
    teacherId: v.id("users"),
    name: v.string(),
    subject: v.string(),
    academicTerm: v.string(),
    code: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_teacherId", ["teacherId"]),

  enrollments: defineTable({
    classId: v.id("classes"),
    studentId: v.id("users"),
    status: enrollmentStatus,
    joinedAt: v.number(),
  })
    .index("by_classId", ["classId"])
    .index("by_studentId", ["studentId"])
    .index("by_classId_and_studentId", ["classId", "studentId"]),

  materials: defineTable({
    classId: v.id("classes"),
    authorId: v.id("users"),
    title: v.string(),
    description: v.string(),
    photoUrl: v.optional(v.string()),
    youtubeUrl: v.optional(v.string()),
    youtubeVideoId: v.optional(v.string()),
    orderIndex: v.number(),
    isPublished: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
    contentType: v.optional(v.union(v.literal("CHAPTER"), v.literal("SUBCHAPTER"))),
    parentMaterialId: v.optional(v.id("materials")),
    prerequisiteAssignmentId: v.optional(v.id("assignments")),
    prerequisiteQuizId: v.optional(v.id("quizzes")),
  })
    .index("by_classId", ["classId"])
    .index("by_classId_and_isPublished", ["classId", "isPublished"])
    .index("by_classId_and_orderIndex", ["classId", "orderIndex"])
    .index("by_authorId", ["authorId"]),

  materialProgressNotes: defineTable({
    materialId: v.id("materials"),
    studentId: v.id("users"),
    isCompleted: v.boolean(),
    personalNote: v.optional(v.string()),
    completedAt: v.optional(v.number()),
    updatedAt: v.number(),
  })
    .index("by_materialId_and_studentId", ["materialId", "studentId"])
    .index("by_studentId", ["studentId"]),

  assignments: defineTable({
    classId: v.id("classes"),
    createdById: v.id("users"),
    title: v.string(),
    instruction: v.string(),
    submissionType,
    deadline: v.number(),
    status: assignmentStatus,
    createdAt: v.number(),
    updatedAt: v.number(),
    materialId: v.optional(v.id("materials")),
  })
    .index("by_classId", ["classId"])
    .index("by_classId_and_status", ["classId", "status"])
    .index("by_createdById", ["createdById"]),

  quizzes: defineTable({
    classId: v.id("classes"),
    createdById: v.id("users"),
    title: v.string(),
    description: v.optional(v.string()),
    questions: v.array(v.object({
      id: v.string(),
      prompt: v.string(),
      options: v.array(v.string()),
      correctIndex: v.number(),
    })),
    isPublished: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
    materialId: v.optional(v.id("materials")),
  })
    .index("by_classId", ["classId"])
    .index("by_classId_and_isPublished", ["classId", "isPublished"])
    .index("by_createdById", ["createdById"]),

  quizAttempts: defineTable({
    quizId: v.id("quizzes"),
    studentId: v.id("users"),
    answers: v.any(),
    correctCount: v.number(),
    totalQuestions: v.number(),
    score: v.number(),
    submittedAt: v.number(),
  }).index("by_quizId_and_studentId", ["quizId", "studentId"]).index("by_studentId", ["studentId"]),

  submissions: defineTable({
    assignmentId: v.id("assignments"),
    studentId: v.id("users"),
    submissionUrl: v.optional(v.string()),
    answerText: v.optional(v.string()),
    fileUrl: v.optional(v.string()),
    note: v.optional(v.string()),
    submittedAt: v.number(),
    updatedAt: v.number(),
    /** Soft delete: record tetap ada untuk audit sampai di-purge admin. */
    // Optional for compatibility with existing submissions created before
    // soft-delete metadata was introduced. New writes always set false.
    isDeleted: v.optional(v.boolean()),
    deletedAt: v.optional(v.number()),
    deletedBy: v.optional(v.id("users")),
    deleteReason: v.optional(v.string()),
    score: v.optional(v.number()),
    feedback: v.optional(v.string()),
    gradedById: v.optional(v.id("users")),
    gradedAt: v.optional(v.number()),
  })
    .index("by_assignmentId_and_studentId", ["assignmentId", "studentId"])
    .index("by_studentId", ["studentId"])
    .index("by_submittedAt", ["submittedAt"])
    .index("by_isDeleted_and_submittedAt", ["isDeleted", "submittedAt"])
    .index("by_assignmentId_and_isDeleted", ["assignmentId", "isDeleted"])
    .index("by_studentId_and_isDeleted", ["studentId", "isDeleted"]),

  /**
   * Metadata file. Binary TIDAK disimpan di tabel ini; hanya storageId.
   * File fisik ada di Convex Storage.
   */
  files: defineTable({
    storageId: v.id("_storage"),
    fileName: v.string(),
    mimeType: v.string(),
    /** Ukuran asli yang dilaporkan client (untuk statistik kompresi). */
    size: v.number(),
    /** Ukuran byte yang benar-benar tersimpan (sumber: metadata storage). */
    compressedSize: v.number(),
    ownerId: v.id("users"),
    assignmentId: v.optional(v.id("assignments")),
    submissionId: v.optional(v.id("submissions")),
    classId: v.optional(v.id("classes")),
    createdAt: v.number(),
    isDeleted: v.boolean(),
    deletedAt: v.optional(v.number()),
    deletedBy: v.optional(v.id("users")),
    deleteReason: v.optional(v.string()),
  })
    .index("by_storageId", ["storageId"])
    .index("by_ownerId", ["ownerId"])
    .index("by_ownerId_and_isDeleted", ["ownerId", "isDeleted"])
    .index("by_assignmentId", ["assignmentId"])
    .index("by_assignmentId_and_isDeleted", ["assignmentId", "isDeleted"])
    .index("by_submissionId", ["submissionId"])
    .index("by_submissionId_and_isDeleted", ["submissionId", "isDeleted"])
    .index("by_isDeleted_and_createdAt", ["isDeleted", "createdAt"]),

  grades: defineTable({
    classId: v.id("classes"),
    studentId: v.id("users"),
    gradedById: v.optional(v.id("users")),
    component: v.string(),
    score: v.optional(v.number()),
    feedback: v.optional(v.string()),
    updatedAt: v.number(),
  })
    .index("by_classId_and_studentId_and_component", [
      "classId",
      "studentId",
      "component",
    ])
    .index("by_classId", ["classId"])
    .index("by_studentId", ["studentId"]),

  auditLogs: defineTable({
    actorId: v.id("users"),
    action: v.string(),
    targetType: v.string(),
    targetId: v.string(),
    reason: v.optional(v.string()),
    metadata: v.optional(v.any()),
    createdAt: v.number(),
  })
    .index("by_actorId", ["actorId"])
    .index("by_createdAt", ["createdAt"])
    .index("by_targetType_and_targetId", ["targetType", "targetId"]),

  lmsSnapshots: defineTable({
    key: v.string(),
    payload: v.any(),
    updatedAt: v.number(),
  }).index("by_key", ["key"]),
});
