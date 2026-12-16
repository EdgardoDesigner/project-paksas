import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

export type DbCtx = QueryCtx | MutationCtx;
export type Actor = Doc<"users">;
export type Role = Actor["role"];

export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Error dengan kode yang bisa dipetakan API route menjadi status HTTP.
 * Pesan tidak pernah berisi stack trace.
 */
export class AppError extends Error {
  code: "UNAUTHORIZED" | "FORBIDDEN" | "NOT_FOUND" | "INVALID";

  constructor(
    code: AppError["code"],
    message: string,
  ) {
    super(`${code}: ${message}`);
    this.name = "AppError";
    this.code = code;
  }
}

export async function findActorByToken(
  ctx: DbCtx,
  token: string | undefined,
): Promise<Actor | null> {
  if (!token || token.length < 32 || token.length > 200) return null;

  const session = await ctx.db
    .query("sessions")
    .withIndex("by_token", (q) => q.eq("token", token))
    .first();

  if (!session) return null;
  if (session.expiresAt <= Date.now()) return null;

  const user = await ctx.db.get("users", session.userId);
  if (!user || !user.isActive) return null;
  return user;
}

export async function requireActor(
  ctx: DbCtx,
  token: string | undefined,
): Promise<Actor> {
  const actor = await findActorByToken(ctx, token);
  if (!actor) throw new AppError("UNAUTHORIZED", "Sesi tidak valid atau sudah berakhir");
  return actor;
}

export function assertRole(actor: Actor, roles: Role[]) {
  if (!roles.includes(actor.role)) {
    throw new AppError("FORBIDDEN", "Peran Anda tidak diizinkan untuk aksi ini");
  }
}

export function isAdmin(actor: Actor) {
  return actor.role === "SUPER_ADMIN";
}

/** Admin boleh semua kelas; guru hanya kelas miliknya. */
export async function requireClassManageAccess(
  ctx: DbCtx,
  actor: Actor,
  classId: Id<"classes">,
) {
  const cls = await ctx.db.get("classes", classId);
  if (!cls) throw new AppError("NOT_FOUND", "Kelas tidak ditemukan");
  if (!isAdmin(actor) && cls.teacherId !== actor._id) {
    throw new AppError("FORBIDDEN", "Kelas ini bukan milik Anda");
  }
  return cls;
}

/** Guru pemilik kelas atau admin. */
export function canManageClass(actor: Actor, teacherId: Id<"users">) {
  return isAdmin(actor) || actor._id === teacherId;
}

export async function requireEnrollment(
  ctx: DbCtx,
  classId: Id<"classes">,
  studentId: Id<"users">,
) {
  const enrollment = await ctx.db
    .query("enrollments")
    .withIndex("by_classId_and_studentId", (q) =>
      q.eq("classId", classId).eq("studentId", studentId),
    )
    .first();
  if (!enrollment || enrollment.status !== "ACTIVE") {
    throw new AppError("FORBIDDEN", "Anda tidak terdaftar aktif di kelas ini");
  }
  return enrollment;
}

/** Cek akses baca ke tugas: siswa terdaftar, guru pemilik, atau admin. */
export async function requireAssignmentAccess(
  ctx: DbCtx,
  actor: Actor,
  assignmentId: Id<"assignments">,
) {
  const assignment = await ctx.db.get("assignments", assignmentId);
  if (!assignment) throw new AppError("NOT_FOUND", "Tugas tidak ditemukan");
  const cls = await ctx.db.get("classes", assignment.classId);
  if (!cls) throw new AppError("NOT_FOUND", "Kelas tugas tidak ditemukan");

  if (isAdmin(actor) || cls.teacherId === actor._id) {
    return { assignment, cls };
  }
  if (actor.role === "SISWA") {
    await requireEnrollment(ctx, cls._id, actor._id);
    if (assignment.status === "DRAFT") {
      throw new AppError("FORBIDDEN", "Tugas belum dipublikasikan");
    }
    return { assignment, cls };
  }
  throw new AppError("FORBIDDEN", "Anda tidak memiliki akses ke tugas ini");
}

export async function writeAuditLog(
  ctx: MutationCtx,
  actor: Actor,
  input: {
    action: string;
    targetType: string;
    targetId: string;
    reason?: string;
    metadata?: Record<string, unknown>;
  },
) {
  await ctx.db.insert("auditLogs", {
    actorId: actor._id,
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId,
    reason: input.reason,
    metadata: input.metadata,
    createdAt: Date.now(),
  });
}
