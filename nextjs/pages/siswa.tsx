import { useEffect, useMemo, useState } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import StudentWorkspace from "../components/StudentWorkspace";
import { ACTIVE_STUDENT_ID, getSession, useLmsStore } from "../lib/lmsTypes";

export default function SiswaPage() {
  const router = useRouter();
  const [authReady, setAuthReady] = useState(false);
  const { db, setDb, cls, showToast } = useLmsStore();

  useEffect(() => {
    const session = getSession();
    if (!session || session.role !== "siswa") {
      router.replace(`/login?next=${encodeURIComponent("/siswa")}`);
      return;
    }
    setAuthReady(true);
  }, [router]);

  const studentId = ACTIVE_STUDENT_ID;

  const submissions = useMemo(() => {
    const result: Record<string, any> = {};
    for (const assignment of cls?.assignments || []) {
      result[assignment.id] = db.submissions?.[assignment.id]?.[studentId] || {};
    }
    return result;
  }, [cls?.assignments, db.submissions]);

  const quizResults = useMemo(() => {
    const result: Record<string, any> = {};
    for (const [quizId, attempt] of Object.entries(db.quizAnswers || {})) {
      result[quizId] = { ...attempt, submittedAt: new Date().toISOString() };
    }
    return result;
  }, [db.quizAnswers]);

  if (!authReady) return null;

  const session = getSession();

  if (!cls) {
    return <div className="grid min-h-screen place-items-center bg-slate-50 text-sm text-slate-500">Belum ada kelas untuk ditampilkan.</div>;
  }

  function handleCompleteStep(stepId: string) {
    setDb((previous) => ({
      ...previous,
      completedSubIds: { ...previous.completedSubIds, [stepId]: true },
    }));
    showToast("Materi ditandai selesai");
  }

  function handleSubmitAssignment(assignmentId: string, payload: { link: string; answerText: string }) {
    const submittedAtIso = new Date().toISOString();
    const submittedAt = new Date().toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
    setDb((previous) => ({
      ...previous,
      submissions: {
        ...previous.submissions,
        [assignmentId]: {
          ...(previous.submissions[assignmentId] || {}),
          [studentId]: { ...payload, checklistDone: true, submittedAt, submittedAtIso },
        },
      },
    }));
    showToast("Tugas berhasil diserahkan");
  }

  function handleUnsubmitAssignment(assignmentId: string) {
    setDb((previous) => {
      const current = previous.submissions[assignmentId] || {};
      const { [studentId]: _removed, ...remainingStudents } = current;
      return {
        ...previous,
        submissions: { ...previous.submissions, [assignmentId]: remainingStudents },
      };
    });
    showToast("Pengumpulan tugas dibatalkan");
  }

  function handleSubmitQuiz(quiz: any, answers: Record<string, number>) {
    const correctCount = quiz.questions.reduce(
      (total: number, question: any) => total + (answers[question.id] === question.correctIndex ? 1 : 0),
      0,
    );
    const totalQuestions = quiz.questions.length;
    setDb((previous) => ({
      ...previous,
      quizAnswers: {
        ...previous.quizAnswers,
        [quiz.id]: {
          answers,
          correctCount,
          totalQuestions,
          score: totalQuestions ? Math.round((correctCount / totalQuestions) * 100) : 0,
        },
      },
    }));
    showToast("Quiz selesai. Nilai langsung ditampilkan");
  }

  return (
    <>
      <Head>
        <title>SINBAR — Ruang Belajar Siswa</title>
        <meta name="description" content="Ruang belajar siswa SINBAR dengan materi, tugas, quiz, dan rekap nilai." />
      </Head>
      <StudentWorkspace
        classNameLabel={cls.name}
        subjectLabel={cls.subject}
        teacherName={cls.teacherName || "Guru Mapel"}
        studentName={session?.name || "Siswa"}
        studentEmail={session?.email || ""}
        chapters={cls.chapters}
        assignments={cls.assignments}
        quizzes={cls.quizzes}
        completedIds={db.completedSubIds}
        submissions={submissions}
        quizResults={quizResults}
        onCompleteStep={handleCompleteStep}
        onSubmitAssignment={handleSubmitAssignment}
        onUnsubmitAssignment={handleUnsubmitAssignment}
        onSubmitQuiz={handleSubmitQuiz}
        onShowToast={showToast}
      />
    </>
  );
}
