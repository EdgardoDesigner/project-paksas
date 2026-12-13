import {
  ACTIVE_STUDENT_ID,
  Assignment,
  Chapter,
  ClassRoom,
  LmsState,
  Submission,
  SubChapter,
} from "./lmsTypes";

export type LearningStatus = "locked" | "unlocked" | "completed";

export interface BlockedBy {
  type: "assignment" | "subchapter" | "chapter";
  id: string;
  title: string;
}

export interface SubChapterProgress {
  subChapter: SubChapter;
  chapterId: string;
  chapterTitle: string;
  status: LearningStatus;
  reason?: string;
  prerequisite?: Assignment;
  blockedBy?: BlockedBy;
}

export interface ChapterProgress {
  chapter: Chapter;
  status: LearningStatus;
  reason?: string;
  prerequisite?: Assignment;
  blockedBy?: BlockedBy;
  completedCount: number;
  totalCount: number;
  subChapters: SubChapterProgress[];
}

export function getSubmission(
  state: LmsState,
  assignmentId: string,
): Submission | undefined {
  return state.submissions[assignmentId]?.[ACTIVE_STUDENT_ID];
}

export function isAssignmentSubmitted(state: LmsState, assignmentId: string): boolean {
  const submission = getSubmission(state, assignmentId);
  return Boolean(
    submission &&
      (submission.link?.trim() ||
        submission.answerText?.trim() ||
        submission.attachments?.length ||
        submission.submittedAt),
  );
}

/**
 * Relasi sub-bab/bab ke tugas belum tersedia di data lama. Untuk data legacy:
 * - item pertama di kelas tidak punya prasyarat tugas;
 * - item berikutnya memakai tugas pertama kelas sebagai prasyarat.
 * Field `prerequisiteAssignmentId` (string/null) dapat ditambahkan nanti untuk
 * mengatur prasyarat secara eksplisit tanpa mengubah logika di bawah.
 */
function resolvePrerequisite(
  cls: ClassRoom,
  explicitAssignmentId: string | null | undefined,
  useLegacyFallback: boolean,
): Assignment | null {
  if (explicitAssignmentId === null) return null;

  const assignmentId =
    explicitAssignmentId || (useLegacyFallback ? cls.assignments[0]?.id : undefined);

  if (!assignmentId) return null;
  return cls.assignments.find((assignment) => assignment.id === assignmentId) ?? null;
}

function assignmentReason(assignment: Assignment) {
  return `Serahkan tugas prasyarat “${assignment.title}” terlebih dahulu.`;
}

export function buildLearningPath(
  cls: ClassRoom,
  state: LmsState,
): ChapterProgress[] {
  let previousChapter: ChapterProgress | null = null;
  let hasSeenSubChapter = false;

  return cls.chapters.map((chapter, chapterIndex) => {
    const chapterPrerequisite = resolvePrerequisite(
      cls,
      chapter.prerequisiteAssignmentId,
      chapterIndex > 0,
    );

    const chapterPrerequisiteDone =
      !chapterPrerequisite || isAssignmentSubmitted(state, chapterPrerequisite.id);

    const previousChapterDone =
      !previousChapter || previousChapter.status === "completed";

    let chapterReason: string | undefined;
    let chapterBlockedBy: BlockedBy | undefined;

    if (!previousChapterDone && previousChapter) {
      chapterReason = `Selesaikan seluruh materi pada ${previousChapter.chapter.title} terlebih dahulu.`;
      chapterBlockedBy = {
        type: "chapter",
        id: previousChapter.chapter.id,
        title: previousChapter.chapter.title,
      };
    } else if (chapterPrerequisite && !chapterPrerequisiteDone) {
      chapterReason = assignmentReason(chapterPrerequisite);
      chapterBlockedBy = {
        type: "assignment",
        id: chapterPrerequisite.id,
        title: chapterPrerequisite.title,
      };
    }

    const chapterBaseUnlocked = !chapterReason;
    let previousSubChapter: SubChapterProgress | null = null;

    const subChapters = chapter.subChapters.map((subChapter) => {
      const firstOverall = !hasSeenSubChapter;
      const subPrerequisite = resolvePrerequisite(
        cls,
        subChapter.prerequisiteAssignmentId,
        !firstOverall,
      );
      const subPrerequisiteDone =
        !subPrerequisite || isAssignmentSubmitted(state, subPrerequisite.id);

      const completed = Boolean(state.completedSubIds[subChapter.id]);

      let status: LearningStatus = "unlocked";
      let reason: string | undefined;
      let blockedBy: BlockedBy | undefined;

      if (completed) {
        status = "completed";
      } else if (!chapterBaseUnlocked) {
        status = "locked";
        reason = chapterReason;
        blockedBy = chapterBlockedBy;
      } else if (previousSubChapter && previousSubChapter.status !== "completed") {
        status = "locked";
        reason = `Selesaikan “${previousSubChapter.subChapter.title}” terlebih dahulu.`;
        blockedBy = {
          type: "subchapter",
          id: previousSubChapter.subChapter.id,
          title: previousSubChapter.subChapter.title,
        };
      } else if (subPrerequisite && !subPrerequisiteDone) {
        status = "locked";
        reason = assignmentReason(subPrerequisite);
        blockedBy = {
          type: "assignment",
          id: subPrerequisite.id,
          title: subPrerequisite.title,
        };
      }

      hasSeenSubChapter = true;

      const progress: SubChapterProgress = {
        subChapter,
        chapterId: chapter.id,
        chapterTitle: chapter.title,
        status,
        reason,
        prerequisite: subPrerequisite ?? undefined,
        blockedBy,
      };

      previousSubChapter = progress;
      return progress;
    });

    const completedCount = subChapters.filter(
      (item) => item.status === "completed",
    ).length;

    const allSubChaptersCompleted =
      subChapters.length > 0 && completedCount === subChapters.length;

    const chapterCompleted =
      subChapters.length > 0
        ? allSubChaptersCompleted
        : Boolean(state.completedSubIds[chapter.id]);

    const chapterStatus: LearningStatus = chapterCompleted
      ? "completed"
      : chapterBaseUnlocked
        ? "unlocked"
        : "locked";

    const progress: ChapterProgress = {
      chapter,
      status: chapterStatus,
      reason: chapterCompleted ? undefined : chapterReason,
      prerequisite: chapterPrerequisite ?? undefined,
      blockedBy: chapterCompleted ? undefined : chapterBlockedBy,
      completedCount,
      totalCount: subChapters.length,
      subChapters,
    };

    previousChapter = progress;
    return progress;
  });
}
