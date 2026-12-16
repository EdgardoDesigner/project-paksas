import { useEffect, useState } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import { ACTIVE_STUDENT_ID, getSession, useLmsStore } from "../lib/lmsTypes";
import { buildLearningPath } from "../lib/learning";
import StudentMaterialView from "../components/StudentMaterialView";
import StudentAssignmentView from "../components/StudentAssignmentView";
import StudentSidebar from "../components/StudentSidebar";

function getBtnClass(activeTab: string, tab: string): string {
  return `bottom-btn${activeTab === tab ? " active" : ""}`;
}

export default function SiswaPage() {
  const router = useRouter();
  const [authReady, setAuthReady] = useState(false);
  const { db, setDb, showToast } = useLmsStore();
  useEffect(() => {
    const session = getSession();
    if (!session || session.role !== "siswa") {
      router.replace(`/login?next=${encodeURIComponent("/siswa")}`);
      return;
    }
    setAuthReady(true);
  }, [router]);
  useEffect(() => {
    if (!router.isReady) return;
    const tab = router.query.tab;
    if (tab === "tugas" || tab === "quiz") setActiveTab(tab);
  }, [router.isReady, router.query.tab]);
  const activeClassId = db.activeClassId || "cls-1";
  const cls = db.classes.find((c) => c.id === activeClassId) || db.classes[0];

  // Use the active student ID constant
  const studentId = ACTIVE_STUDENT_ID;

  // Build sequential learning path
  const path = cls ? buildLearningPath(cls, db) : [];

  // Get the active student from class enrollments
  const activeStudent = cls?.students.find(
    (s: any) => s.id === studentId,
  ) || cls?.students[0];

  // State for active tab: "materi", "tugas", "quiz"
  const [activeTab, setActiveTab] = useState("materi");
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string | null>(null);
  const [quizOpenId, setQuizOpenId] = useState<string | null>(null);
  const [quizDrafts, setQuizDrafts] = useState<Record<string, Record<string, number>>>({});
  const [selectedId, setSelectedId] = useState<
    string | null
  >(path[0]?.chapter?.id || null);

  // Material view onSelect handler
  const onSelect = (id: string) => {
    void router.push(`/siswa/materi/${encodeURIComponent(id)}`);
  };

  // Material view onComplete handler
  const onComplete = (id: string) => {
    setDb((previous) => ({
      ...previous,
      completedSubIds: { ...previous.completedSubIds, [id]: true },
    }));
    showToast("Materi ditandai selesai");
  };

  // Material view onGoToAssignment handler
  const onGoToAssignment = (assignmentId: string) => {
    setActiveTab("tugas");
    setSelectedId(assignmentId);
  };

  // Render material content
  const renderMaterial = () => {
    if (!path.length) {
      return (
        <div className="empty-state">
          Belum ada materi untuk kelas ini.
        </div>
      );
    }

    // Find the effective ID for material selection
    return (
      <StudentMaterialView
        path={path}
        selectedId={selectedId || null}
        onSelect={onSelect}
        onComplete={onComplete}
        onGoToAssignment={onGoToAssignment}
      />
    );
  };

  // Render assignments list (Google Classroom style)
  const renderAssignments = cls?.assignments?.map(
    (assignment: any, index: number) => {
      const submission =
        db.submissions?.[assignment.id]?.[studentId];
      const graded = typeof submission?.score === "number";
      const submitted = Boolean(
        submission &&
          (submission.link?.trim() ||
            submission.answerText?.trim() ||
            submission.attachments?.length ||
            submission.submittedAt),
      );
      const late = submission?.submittedAtIso
        ? new Date(submission.submittedAtIso) > new Date(`${assignment.deadline}T23:59:59`)
        : false;
      const status: "unsubmitted" | "submitted" | "late" | "graded" =
        graded ? "graded" : submitted ? (late ? "late" : "submitted") : "unsubmitted";

      return { assignment, status, submission };
    },
  ) || [];

  // Render quiz with immediate score (no leaderboard)
  const renderQuiz = cls?.quizzes?.map((quiz: any) => {
    const attemptKey = quiz.id;
    const attemptResult = db.quizAnswers?.[attemptKey];

    const totalQuestions = quiz.questions?.length || 0;
    const correctCount = attemptResult?.correctCount || 0;
    const score = attemptResult?.score || null;

    // Check if student already attempted this quiz
    const hasAttempted = !!attemptResult && score !== null;

    return (
      <section key={quiz.id} className="task-quiz-item">
        <div className="student-quiz-head">
          <div><h2>{quiz.title}</h2><p>{quiz.description || "Pilih jawaban yang paling tepat."}</p></div>
          <span className="student-quiz-count">{totalQuestions} soal</span>
        </div>
        {hasAttempted ? (
          <div className="student-score"><strong>Nilai: {score}</strong><span>{correctCount}/{totalQuestions} jawaban benar</span></div>
        ) : quizOpenId === quiz.id ? (
          <form className="task-quiz-form" onSubmit={(event) => { event.preventDefault(); handleSubmitQuiz(quiz, quizDrafts[quiz.id] || {}); setQuizOpenId(null); }}>
            {quiz.questions?.map((q: any, index: number) => (
              <fieldset key={q.id} className="task-quiz-question">
                <legend className="task-quiz-question-title">{index + 1}. {q.question}</legend>
                <div className="option-list">{q.options?.map((option: string, optionIndex: number) => (
                  <label key={optionIndex} className="option-item"><input type="radio" name={`${quiz.id}-${q.id}`} checked={quizDrafts[quiz.id]?.[q.id] === optionIndex} onChange={() => setQuizDrafts((previous) => ({ ...previous, [quiz.id]: { ...(previous[quiz.id] || {}), [q.id]: optionIndex } }))} /><span>{option}</span></label>
                ))}</div>
              </fieldset>
            ))}
            <div className="task-quiz-actions"><button type="button" className="btn btn-ghost" onClick={() => setQuizOpenId(null)}>Batal</button><button type="submit" className="btn btn-primary" disabled={Object.keys(quizDrafts[quiz.id] || {}).length < totalQuestions}>Kirim jawaban</button></div>
          </form>
        ) : <button type="button" className="btn btn-primary student-quiz-start" onClick={() => setQuizOpenId(quiz.id)}>Kerjakan kuis</button>}
      </section>
    );
  }) || [];

  // Get student name for topbar
  const studentName = activeStudent?.name || "Alya Putri";

  if (!authReady) return null;

  const session = getSession();
  if (!cls) return <div className="student-empty">Belum ada kelas untuk ditampilkan.</div>;

  function handleSubmitAssignment(assignmentId: string, payload: { link: string; answerText: string }) {
    const now = new Date();
    setDb((previous) => ({
      ...previous,
      submissions: {
        ...previous.submissions,
        [assignmentId]: {
          ...(previous.submissions[assignmentId] || {}),
          [studentId]: { ...payload, checklistDone: true, submittedAt: now.toLocaleString("id-ID"), submittedAtIso: now.toISOString() },
        },
      },
    }));
    showToast("Tugas berhasil diserahkan");
  }

  function handleUnsubmitAssignment(assignmentId: string) {
    setDb((previous) => {
      const submissions = { ...previous.submissions };
      const students = { ...(submissions[assignmentId] || {}) };
      delete students[studentId];
      submissions[assignmentId] = students;
      return { ...previous, submissions };
    });
    showToast("Pengumpulan tugas dibatalkan");
  }

  function handleSubmitQuiz(quiz: any, answers: Record<string, number>) {
    const correctCount = quiz.questions.filter((question: any) => answers[question.id] === question.correctIndex).length;
    const totalQuestions = quiz.questions.length;
    setDb((previous) => ({ ...previous, quizAnswers: { ...previous.quizAnswers, [quiz.id]: { answers, correctCount, totalQuestions, score: totalQuestions ? Math.round((correctCount / totalQuestions) * 100) : 0 } } }));
    showToast("Kuis selesai. Nilai langsung ditampilkan");
  }

  return (
    <div className="sifora-app">
      <Head>
        <title>SINBAR — Ruang Belajar Siswa</title>
        <meta
          name="description"
          content="Ruang belajar siswa SINBAR: materi, tugas, dan nilai dalam satu tempat."
        />
      </Head>

      {/* Topbar */}
      <header className="topbar">
        <div className="topbar-inner">
          <a href="/siswa" className="brand">
            <div className="brand-badge">
              <span className="ms ms-fill">menu_book</span>
            </div>
            <div>
              <div className="brand-title">
                SINBAR <span className="student-pill">SISWA</span>
              </div>
              <div className="brand-sub">Ruang Belajar Mudah &amp; Terarah</div>
            </div>
          </a>

          <div className="topbar-controls student-topbar-controls">
            <select className="class-select" id="classSelect" aria-label="Pilih Kelas" value={activeClassId} onChange={(event) => setDb((previous) => ({ ...previous, activeClassId: event.target.value }))}>
              {db.classes.map((c: any) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <a className="student-chip" href="/profil">
              <span className="ms ms-sm">
                account_circle
              </span>
              <span id="studentName">{studentName}</span>
            </a>
            <a href="/" className="btn btn-soft btn-sm">
              <span className="ms ms-sm">switch_account</span>
              <span>Mode Guru</span>
            </a>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container student-main">
        <div className="student-workspace-layout">
          <StudentSidebar active={activeTab as "materi" | "tugas" | "quiz"} onNavigate={(tab) => setActiveTab(tab)} />
          <div className="student-workspace-content">
          <section className="student-class-hero">
            <div><span className="student-hero-kicker">KELAS AKTIF</span><h1>{cls.name}</h1><p>{cls.subject}</p></div>
            <span className="ms ms-lg" aria-hidden="true">school</span>
          </section>
          <div className="space-y-6">

          {/* Content Area */}
          {activeTab === "materi" && renderMaterial()}
          {activeTab === "tugas" && (
            <div className="pt-24">
              <h1 className="student-section-title">
                Daftar Tugas
              </h1>
              {selectedAssignmentId ? (() => {
                const selected = renderAssignments.find((item: any) => item.assignment.id === selectedAssignmentId);
                if (!selected) return null;
                return <StudentAssignmentView key={selected.assignment.id} assignment={selected.assignment} teacherName={cls.teacherName || "Guru Mapel"} studentName={session?.name || studentName} submission={selected.submission} classComments={[]} privateComments={[]} onBack={() => setSelectedAssignmentId(null)} onSubmit={(payload) => { handleSubmitAssignment(selected.assignment.id, payload); return true; }} onUnsubmit={() => handleUnsubmitAssignment(selected.assignment.id)} onAddClassComment={() => undefined} onAddPrivateComment={() => undefined} />;
              })() : renderAssignments.length > 0 ? (
                <div className="space-y-4">
                  {renderAssignments.map(({ assignment, status }: any) => (
                    <button type="button" key={assignment.id} className="task-row" onClick={() => setSelectedAssignmentId(assignment.id)}>
                      <span className={`task-row-icon ${status === "unsubmitted" ? "is-pending" : "is-submitted"}`}><span className="ms">assignment</span></span>
                      <span className="task-row-copy"><span className="task-row-title">{assignment.title}</span><span className="task-row-meta">Tenggat {new Date(assignment.deadline).toLocaleDateString("id-ID", { dateStyle: "medium" })}</span></span>
                      <span className={`task-row-status ${status === "unsubmitted" ? "" : "is-submitted"}`}>{status === "graded" ? "Dinilai" : status === "submitted" || status === "late" ? "Sudah diserahkan" : "Belum diserahkan"}</span><span className="ms task-row-chevron">chevron_right</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  Tidak ada tugas yang diterbitkan
                </div>
              )}
            </div>
          )}
          {activeTab === "quiz" && (
            <div className="student-tab-panel">
              <h1 className="student-section-title">
                Kuis &amp; Nilai
              </h1>
              {renderQuiz.length > 0 ? (
                <div className="space-y-6">
                  {renderQuiz}
                </div>
              ) : (
                <div className="empty-state">
                  <strong>Belum ada kuis</strong>
                  <p>Kuis akan tampil setelah materi selesai dibaca.</p>
                </div>
              )}
            </div>
          )}
        </div>
          </div>
        </div>
      </main>
    </div>
  );
}
