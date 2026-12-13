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
  })
    .index("by_classId", ["classId"])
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
  })
    .index("by_classId", ["classId"])
    .index("by_createdById", ["createdById"]),

  submissions: defineTable({
    assignmentId: v.id("assignments"),
    studentId: v.id("users"),
    submissionUrl: v.optional(v.string()),
    fileUrl: v.optional(v.string()),
    note: v.optional(v.string()),
    submittedAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_assignmentId_and_studentId", ["assignmentId", "studentId"])
    .index("by_studentId", ["studentId"]),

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
  }).index("by_actorId", ["actorId"]),

  lmsSnapshots: defineTable({
    key: v.string(),
    payload: v.any(),
    updatedAt: v.number(),
  }).index("by_key", ["key"]),
});
