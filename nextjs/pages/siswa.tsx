import { useEffect, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import {
  ACTIVE_STUDENT_ID,
  getSession,
  saveSession,
  useLmsStore,
  type ClassRoom,
  type LmsState,
} from "../lib/lmsTypes";
import { buildLearningPath, isAssignmentSubmitted } from "../lib/learning";
import StudentMaterialView from "../components/StudentMaterialView";
import StudentAssignmentView from "../components/StudentAssignmentView";
import StudentSidebar from "../components/StudentSidebar";
import SbHeader from "../components/SbHeader";
import SbIcon from "../components/SbIcon";
import { getRequestUser, homeForRole, loginLocation, type ServerUser } from "../lib/serverAuth";

type TabId = "materi" | "tugas" | "quiz";

const TABS: { id: TabId; label: string }[] = [
  { id: "materi", label: "Materi" },
  { id: "tugas", label: "Tugas kelas" },
  { id: "quiz", label: "Nilai & Kuis" },
];

/** Warna banner kelas. Semuanya lolos kontras dengan teks putih. */
const BANNER_COLORS = ["#2456e0", "#0f766e", "#6d28d9", "#c2410c", "#be185d", "#0369a1"];

function bannerColor(index: number) {
  return BANNER_COLORS[index % BANNER_COLORS.length];
}

function formatDate(deadline: string) {
  const date = new Date(`${deadline}T00:00:00`);
  if (Number.isNaN(date.getTime())) return deadline;
  return date.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
}

/** Ringkasan satu kelas untuk kartu di beranda dan panel samping. */
function summarizeClass(cls: ClassRoom, db: LmsState) {
  const unitIds = cls.chapters.flatMap((chapter) =>
    chapter.subChapters.length > 0 ? chapter.subChapters.map((sub) => sub.id) : [chapter.id],
  );
  const done = unitIds.filter((id) => db.completedSubIds[id]).length;
  const pending = cls.assignments
    .filter((assignment) => !isAssignmentSubmitted(db, assignment.id))
    .sort((a, b) => a.deadline.localeCompare(b.deadline));
  const next = pending[0];
  let urgent = false;
  let dueText = "Tidak ada tugas yang mendesak";
  if (next) {
    const end = new Date(`${next.deadline}T23:59:59`).getTime();
    const daysLeft = Math.ceil((end - Date.now()) / 86400000);
    urgent = daysLeft <= 7;
    dueText = `${daysLeft < 0 ? "Lewat tenggat" : "Tenggat"} ${formatDate(next.deadline)} · ${next.title}`;
  }
  return {
    done,
    total: unitIds.length,
    percent: unitIds.length ? Math.round((done / unitIds.length) * 100) : 0,
    pendingCount: pending.length,
    next,
    urgent,
    dueText,
  };
}

function homeQuery(value: string | string[] | undefined) {
  return typeof value === "string" ? value : "";
}

async function compressAssignmentImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || typeof createImageBitmap === "undefined") return file;
  try {
    const image = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
    if (!blob || blob.size >= file.size) return file;
    const name = file.name.replace(/\.[^.]+$/, "") + ".jpg";
    return new File([blob], name, { type: "image/jpeg", lastModified: file.lastModified });
  } catch {
    return file;
  }
}

function uploadMimeType(file: File) {
  if (file.type) return file.type;
  const extension = file.name.split(".").pop()?.toLowerCase();
  const types: Record<string, string> = {
    zip: "application/zip", pdf: "application/pdf", txt: "text/plain", jpg: "image/jpeg", jpeg: "image/jpeg",
    png: "image/png", webp: "image/webp", doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ppt: "application/vnd.ms-powerpoint", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    xls: "application/vnd.ms-excel", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  };
  return types[extension || ""] || "application/octet-stream";
}

export default function SiswaPage({ authUser }: { authUser: ServerUser }) {
  const router = useRouter();
  const [authReady, setAuthReady] = useState(false);
  const { db, setDb, toast, showToast } = useLmsStore();
  const [activeTab, setActiveTab] = useState<TabId>("materi");
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string | null>(null);
  const [quizOpenId, setQuizOpenId] = useState<string | null>(null);
  const [quizDrafts, setQuizDrafts] = useState<Record<string, Record<string, number>>>({});
  const [serverClasses, setServerClasses] = useState<any[]>([]);
  const [assignmentSaving, setAssignmentSaving] = useState(false);

  const kelasParam = homeQuery(router.query.kelas);
  const tabParam = homeQuery(router.query.tab);
  const assignmentParam = homeQuery(router.query.assignment);

  useEffect(() => {
    saveSession({ name: authUser.name, email: authUser.email, role: authUser.role });
    setAuthReady(true);
    let active = true;
    const refreshAssignments = () => fetch("/api/siswa/assignments", { cache: "no-store" })
      .then(async (response) => {
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(body.error || "Tugas Convex belum dapat dimuat.");
        if (active) {
          const onlineClasses = Array.isArray(body.classes) ? body.classes : [];
          setServerClasses(onlineClasses);
          setDb((previous) => {
            const merged = [...previous.classes];
            const serverQuizAnswers = { ...previous.quizAnswers };
            let changed = false;
            onlineClasses.forEach((onlineClass: any) => {
              const onlineMaterials = Array.isArray(onlineClass.materials) ? onlineClass.materials : [];
              const materialById = new Map(onlineMaterials.map((material: any) => [String(material.id), material]));
              const toUnit = (material: any) => ({
                id: material.id,
                title: material.title,
                readTime: "5 menit baca",
                description: material.description || "",
                highlight: "",
                articleBody: material.description || "",
                photoUrl: material.photoUrl || "",
                youtubeUrl: material.youtubeUrl || "",
                prerequisiteAssignmentId: material.prerequisiteAssignmentId,
                prerequisiteQuizId: material.prerequisiteQuizId,
              });
              const chapterRows = onlineMaterials.filter((material: any) => material.contentType !== "SUBCHAPTER" || !materialById.has(String(material.parentMaterialId))).map((chapter: any) => ({
                chapter: toUnit(chapter),
                subChapters: onlineMaterials.filter((sub: any) => sub.contentType === "SUBCHAPTER" && String(sub.parentMaterialId) === String(chapter.id)).map((sub: any) => toUnit(sub)),
              }));
              const assignmentRows = (onlineClass.assignments || []).map((assignment: any) => ({
                id: assignment.id,
                title: assignment.title,
                instruction: assignment.instruction || "",
                deadline: assignment.deadline || "",
                materialId: assignment.materialId,
              }));
              const quizRows = (onlineClass.quizzes || []).map((quiz: any) => ({
                id: quiz.id,
                title: quiz.title,
                description: quiz.description || "",
                questions: (quiz.questions || []).map((question: any) => ({ ...question, question: question.question || question.prompt })),
                materialId: quiz.materialId,
              }));
              (onlineClass.quizzes || []).forEach((quiz: any) => {
                if (quiz.attempt) serverQuizAnswers[quiz.id] = quiz.attempt;
              });
              const existingIndex = merged.findIndex((item) => item.name === onlineClass.name && item.subject === onlineClass.subject);
              if (existingIndex >= 0) {
                if (JSON.stringify(merged[existingIndex].assignments) !== JSON.stringify(assignmentRows) || JSON.stringify(merged[existingIndex].quizzes) !== JSON.stringify(quizRows)) {
                  merged[existingIndex] = { ...merged[existingIndex], chapters: chapterRows.length ? chapterRows.map((row: any) => ({ ...row.chapter, subChapters: row.subChapters })) : merged[existingIndex].chapters, assignments: assignmentRows, quizzes: quizRows };
                  changed = true;
                }
              } else {
                merged.push({
                  id: onlineClass.id,
                  name: onlineClass.name,
                  subject: onlineClass.subject,
                  students: [],
                  chapters: chapterRows.map((row: any) => ({ ...row.chapter, subChapters: row.subChapters })),
                  assignments: assignmentRows,
                  quizzes: quizRows,
                });
                changed = true;
              }
            });
            if (!changed && JSON.stringify(serverQuizAnswers) === JSON.stringify(previous.quizAnswers)) return previous;
            return { ...previous, classes: merged, quizAnswers: serverQuizAnswers };
          });
        }
      })
      .catch((error) => console.warn("[siswa] Tugas Convex belum dimuat:", error));
    refreshAssignments();
    const timer = window.setInterval(refreshAssignments, 15000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [router, authUser]);

  useEffect(() => {
    if (!router.isReady) return;
    if (tabParam === "materi" || tabParam === "tugas" || tabParam === "quiz") setActiveTab(tabParam);
    if (assignmentParam) setSelectedAssignmentId(assignmentParam);
  }, [router.isReady, tabParam, assignmentParam]);

  // Kelas yang dipilih lewat alamat (?kelas=...) menjadi kelas aktif, termasuk untuk halaman baca.
  useEffect(() => {
    if (!router.isReady || !kelasParam) return;
    if (db.activeClassId !== kelasParam && db.classes.some((item) => item.id === kelasParam)) {
      setDb((previous) => ({ ...previous, activeClassId: kelasParam }));
    }
  }, [router.isReady, kelasParam, db.activeClassId, db.classes, setDb]);

  if (!authReady || !router.isReady) return null;

  const session = getSession();
  const studentName = session?.name || authUser.name || "Siswa";
  const isHome = !kelasParam && !tabParam;
  const cls =
    db.classes.find((item) => item.id === (kelasParam || db.activeClassId)) || db.classes[0];
  const classIndex = cls ? Math.max(0, db.classes.findIndex((item) => item.id === cls.id)) : 0;

  const toastNode = (
    <div className={`sb-toast${toast.show ? " show" : ""}`} role="status" aria-live="polite">
      {toast.msg}
    </div>
  );

  /* ------------------------- Beranda siswa: daftar kelas ------------------------- */
  if (isHome || !cls) {
    return (
      <div className="sb-page">
        <Head><title>SINBAR — Kelas Anda</title><meta name="description" content="Daftar kelas siswa SINBAR: materi, tugas, dan nilai." /></Head>
        <SbHeader userName={studentName} />
        <main className="sb-dashboard-layout">
          <div className="sb-nav-host">
            <StudentSidebar
              active={activeTab}
              onNavigate={(tab) => {
                const targetClass = db.activeClassId || db.classes[0]?.id;
                if (targetClass) void router.push(`/siswa?kelas=${encodeURIComponent(targetClass)}&tab=${tab}`);
              }}
            />
          </div>
          <div className="sb-dashboard-main">
          <div className="sb-home">
          <div><h1>Kelas Anda</h1><p className="sb-home-subtitle">Pilih kelas untuk melanjutkan belajar.</p></div>
          {db.classes.length === 0 ? <div className="sb-empty">Belum ada kelas untuk ditampilkan.</div> : (
            <div className="sb-cards">
              {db.classes.map((item, index) => {
                const summary = summarizeClass(item, db);
                const href = `/siswa?kelas=${encodeURIComponent(item.id)}`;
                return (
                  <article key={item.id} className="sb-card">
                    <Link href={href} className="sb-card-banner" style={{ background: bannerColor(index) }} onClick={() => setDb((previous) => ({ ...previous, activeClassId: item.id }))}>
                      <span className="sb-card-name">{item.subject}</span><span className="sb-card-sub">{item.name}</span><span className="sb-card-teacher">{item.teacherName || "Guru mapel"}</span>
                    </Link>
                    <div className="sb-card-body">
                      <div className={`sb-card-due ${summary.urgent ? "is-urgent" : "is-calm"}`}>{summary.dueText}</div>
                      <div><div className="sb-meter-label"><span>Progres belajar</span><span>{summary.percent}%</span></div><div className="sb-meter" aria-hidden="true"><span style={{ width: `${summary.percent}%` }} /></div></div>
                    </div>
                    <div className="sb-card-foot">
                      <Link href={`${href}&tab=tugas`} className="sb-icon-btn" aria-label={`Tugas kelas ${item.subject}`} onClick={() => setDb((previous) => ({ ...previous, activeClassId: item.id }))}><SbIcon name="task" /></Link>
                      <Link href={href} className="sb-icon-btn" aria-label={`Materi kelas ${item.subject}`} onClick={() => setDb((previous) => ({ ...previous, activeClassId: item.id }))}><SbIcon name="book" /></Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          </div>
          </div>
        </main>
        {toastNode}
      </div>
    );
  }

  /* ------------------------- Halaman kelas ------------------------- */
  const path = buildLearningPath(cls, db);
  const summary = summarizeClass(cls, db);

  const serverClass = serverClasses.find((item) => item.name === cls.name && item.subject === cls.subject);
  const assignmentsForClass = serverClass?.assignments || cls.assignments;
  const assignmentItems = assignmentsForClass.map((assignment: any) => {
    const submission = assignment.submission || db.submissions?.[assignment.id]?.[ACTIVE_STUDENT_ID];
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
    const status: "unsubmitted" | "submitted" | "late" | "graded" = graded
      ? "graded"
      : submitted
        ? late
          ? "late"
          : "submitted"
        : "unsubmitted";
    return { assignment, status, submission };
  });

  function selectTab(tab: TabId) {
    setActiveTab(tab);
    setSelectedAssignmentId(null);
  }

  async function handleSubmitAssignment(assignmentId: string, payload: { link: string; answerText: string; attachments: File[] }) {
    setAssignmentSaving(true);
    try {
    const response = await fetch("/api/siswa/assignments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assignmentId, link: payload.link, answerText: payload.answerText }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "Pengumpulan gagal disimpan.");
    const submissionId = result.result?.submissionId;
    if (payload.attachments.length && !submissionId) throw new Error("Tugas tersimpan, tetapi lampiran belum bisa dikaitkan. Muat ulang lalu coba lagi.");

    for (const originalFile of payload.attachments) {
      const file = await compressAssignmentImage(originalFile);
      const mimeType = uploadMimeType(file);
      const kind = mimeType.startsWith("image/") ? "image" : "document";
      const maximumSize = kind === "image" ? 12 * 1024 * 1024 : 20 * 1024 * 1024;
      if (file.size <= 0 || file.size > maximumSize) throw new Error(`${file.name} melebihi batas ukuran ${kind === "image" ? "12 MB" : "20 MB"}.`);
      const prepareResponse = await fetch("/api/siswa/files", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "prepare", kind }),
      });
      const prepared = await prepareResponse.json().catch(() => ({}));
      if (!prepareResponse.ok) throw new Error(prepared.error || `Gagal menyiapkan ${file.name}.`);
      const uploadResponse = await fetch(prepared.uploadUrl, { method: "POST", headers: { "Content-Type": mimeType }, body: file });
      const uploaded = await uploadResponse.json().catch(() => ({}));
      if (!uploadResponse.ok || !uploaded.storageId) throw new Error(`Gagal mengunggah ${file.name}.`);
      const registerResponse = await fetch("/api/siswa/files", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "register", storageId: uploaded.storageId, assignmentId, submissionId,
          fileName: file.name, mimeType, originalSize: originalFile.size, compressedSize: file.size,
        }),
      });
      const registered = await registerResponse.json().catch(() => ({}));
      if (!registerResponse.ok) throw new Error(registered.error || `Gagal menyimpan lampiran ${file.name}.`);
    }

    const now = new Date();
    const savedSubmission = {
      link: payload.link,
      answerText: payload.answerText,
      submittedAt: now.toLocaleString("id-ID"),
      score: null,
      feedback: "",
    };
    setServerClasses((previous) => previous.map((item) => item.name === cls.name && item.subject === cls.subject
      ? { ...item, assignments: item.assignments.map((assignment: any) => assignment.id === assignmentId
        ? { ...assignment, submission: savedSubmission }
        : assignment) }
      : item));
    setDb((previous) => ({
      ...previous,
      submissions: {
        ...previous.submissions,
        [assignmentId]: {
          ...(previous.submissions[assignmentId] || {}),
          [ACTIVE_STUDENT_ID]: {
            ...savedSubmission,
            checklistDone: true,
            submittedAt: now.toLocaleString("id-ID"),
            submittedAtIso: now.toISOString(),
          },
        },
      },
    }));
    const refresh = await fetch("/api/siswa/assignments", { cache: "no-store" });
    const freshData = await refresh.json().catch(() => ({}));
    if (refresh.ok && Array.isArray(freshData.classes)) setServerClasses(freshData.classes);
    showToast("Tugas berhasil diserahkan");
    return true;
    } finally {
      setAssignmentSaving(false);
    }
  }

  function handleUnsubmitAssignment(assignmentId: string) {
    setDb((previous) => {
      const submissions = { ...previous.submissions };
      const students = { ...(submissions[assignmentId] || {}) };
      delete students[ACTIVE_STUDENT_ID];
      submissions[assignmentId] = students;
      return { ...previous, submissions };
    });
    showToast("Pengumpulan tugas dibatalkan");
  }

  async function handleSubmitQuiz(quiz: any, answers: Record<string, number>) {
    const correctCount = quiz.questions.filter((question: any) => answers[question.id] === question.correctIndex).length;
    const totalQuestions = quiz.questions.length;
    const response = await fetch("/api/siswa/assignments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ quizId: quiz.id, answers }) });
    if (!response.ok) {
      showToast("Jawaban quiz belum tersimpan.");
      return;
    }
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
    showToast("Kuis selesai. Nilai langsung ditampilkan");
  }

  const renderQuiz = cls.quizzes?.map((quiz: any) => {
    const attempt = db.quizAnswers?.[quiz.id];
    const totalQuestions = quiz.questions?.length || 0;
    const hasAttempted = Boolean(attempt) && typeof attempt.score === "number";

    return (
      <section key={quiz.id} className="task-quiz-item">
        <div className="student-quiz-head">
          <div><h2>{quiz.title}</h2><p>{quiz.description || "Pilih jawaban yang paling tepat."}</p></div>
          <span className="student-quiz-count">{totalQuestions} soal</span>
        </div>
        {hasAttempted ? (
          <div className="student-score"><strong>Nilai: {attempt.score}</strong><span>{attempt.correctCount}/{totalQuestions} jawaban benar</span></div>
        ) : quizOpenId === quiz.id ? (
          <form
            className="task-quiz-form"
            onSubmit={(event) => {
              event.preventDefault();
              handleSubmitQuiz(quiz, quizDrafts[quiz.id] || {});
              setQuizOpenId(null);
            }}
          >
            {quiz.questions?.map((q: any, index: number) => (
              <fieldset key={q.id} className="task-quiz-question">
                <legend className="task-quiz-question-title">{index + 1}. {q.question}</legend>
                <div className="option-list">
                  {q.options?.map((option: string, optionIndex: number) => (
                    <label key={optionIndex} className="option-item">
                      <input
                        type="radio"
                        name={`${quiz.id}-${q.id}`}
                        checked={quizDrafts[quiz.id]?.[q.id] === optionIndex}
                        onChange={() =>
                          setQuizDrafts((previous) => ({
                            ...previous,
                            [quiz.id]: { ...(previous[quiz.id] || {}), [q.id]: optionIndex },
                          }))
                        }
                      />
                      <span>{option}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
            <div className="task-quiz-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setQuizOpenId(null)}>Batal</button>
              <button type="submit" className="btn btn-primary" disabled={Object.keys(quizDrafts[quiz.id] || {}).length < totalQuestions}>Kirim jawaban</button>
            </div>
          </form>
        ) : (
          <button type="button" className="btn btn-primary student-quiz-start" onClick={() => setQuizOpenId(quiz.id)}>Kerjakan kuis</button>
        )}
      </section>
    );
  }) || [];

  const statusPill = (status: string) =>
    status === "graded"
      ? { label: "Dinilai", tone: "sb-pill-green" }
      : status === "submitted" || status === "late"
        ? { label: "Sudah diserahkan", tone: "sb-pill-blue" }
        : { label: "Belum diserahkan", tone: "sb-pill-orange" };

  const selectedAssignment = assignmentItems.find((item) => item.assignment.id === selectedAssignmentId);

  function nextUnlockLabel(assignmentId: string) {
    for (const chapter of path) {
      if (chapter.blockedBy?.type === "assignment" && chapter.blockedBy.id === assignmentId && chapter.status === "locked") return chapter.chapter.title.split(":")[0];
      for (const sub of chapter.subChapters) {
        if (sub.blockedBy?.type === "assignment" && sub.blockedBy.id === assignmentId && sub.status === "locked") return sub.subChapter.title.split(":")[0];
      }
    }
    return undefined;
  }

  if (activeTab === "tugas" && selectedAssignment) {
    return (
      <div className="sb-page">
        <Head><title>{`${selectedAssignment.assignment.title} — SINBAR`}</title></Head>
        <SbHeader backHref={`/siswa?kelas=${encodeURIComponent(cls.id)}&tab=tugas`} onBack={() => { setSelectedAssignmentId(null); void router.push(`/siswa?kelas=${encodeURIComponent(cls.id)}&tab=tugas`, undefined, { shallow: true }); }} backLabel="Kembali ke kelas" title={cls.subject} subtitle={cls.name} userName={studentName} />
        <main className="sb-class">
        <StudentAssignmentView
          key={selectedAssignment.assignment.id}
          assignment={{ ...selectedAssignment.assignment, className: cls.name, classSubject: cls.subject, points: selectedAssignment.assignment.points ?? 100 }}
          teacherName={cls.teacherName || "Guru Mapel"}
          studentName={studentName}
          submission={selectedAssignment.submission}
          nextLockedLabel={nextUnlockLabel(selectedAssignment.assignment.id)}
          onBack={() => setSelectedAssignmentId(null)}
          onSubmit={(payload) => handleSubmitAssignment(selectedAssignment.assignment.id, payload)}
          onUnsubmit={() => handleUnsubmitAssignment(selectedAssignment.assignment.id)}
          saving={assignmentSaving}
        />
        </main>
        {toastNode}
      </div>
    );
  }

  return (
    <div className="sb-page">
      <Head>
        <title>{`${cls.subject} — SINBAR`}</title>
        <meta name="description" content={`Ruang belajar ${cls.subject}: materi, tugas, dan nilai.`} />
      </Head>
      <SbHeader backHref="/siswa" backLabel="Kembali ke daftar kelas" title={cls.subject} subtitle={cls.name} userName={studentName} />
      <div className="sb-tabs" role="tablist" aria-label="Bagian kelas">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            className="sb-tab"
            aria-selected={activeTab === tab.id}
            aria-current={activeTab === tab.id ? "page" : undefined}
            onClick={() => selectTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <main className="sb-class">
        <section className="sb-class-banner" style={{ background: bannerColor(classIndex) }}>
          <h1>{cls.subject}</h1>
          <p>{`${cls.name} · ${cls.teacherName || "Guru mapel"}`}</p>
        </section>
        <div className="sb-class-grid">
          <aside className="sb-side" aria-label="Ringkasan kelas">
            <div className="sb-panel">
              <h2>Tenggat mendatang</h2>
              <div className={`sb-card-due ${summary.urgent ? "is-urgent" : "is-calm"}`}>{summary.dueText}</div>
              {summary.pendingCount > 1 && (
                <button type="button" className="sb-btn sb-btn-ghost" style={{ minHeight: 44 }} onClick={() => selectTab("tugas")}>
                  {`Lihat ${summary.pendingCount} tugas`}
                </button>
              )}
            </div>
            <div className="sb-panel">
              <h2>Progres belajar</h2>
              <div className="sb-meter" aria-hidden="true"><span style={{ width: `${summary.percent}%` }} /></div>
              <div className="sb-meter-label"><span>{`${summary.done} dari ${summary.total} bagian selesai`}</span><span>{summary.percent}%</span></div>
            </div>
          </aside>

          <div className="sb-main">
            {activeTab === "materi" && (
              <StudentMaterialView
                path={path}
                selectedId={null}
                onSelect={(id) => { void router.push(`/siswa/materi/${encodeURIComponent(id)}?kelas=${encodeURIComponent(cls.id)}`, undefined, { shallow: true }); }}
                onComplete={(id) => {
                  setDb((previous) => ({ ...previous, completedSubIds: { ...previous.completedSubIds, [id]: true } }));
                  showToast("Materi ditandai selesai");
                }}
                onGoToAssignment={(id) => { setActiveTab("tugas"); setSelectedAssignmentId(id); }}
              />
            )}

            {activeTab === "tugas" && (
              <>
                <h2 className="sb-section-title">Daftar tugas</h2>
                {selectedAssignment ? (
                  <div className="sifora-app sb-legacy">
                    <StudentAssignmentView
                      key={selectedAssignment.assignment.id}
                      assignment={selectedAssignment.assignment}
                      teacherName={cls.teacherName || "Guru Mapel"}
                      studentName={studentName}
                      submission={selectedAssignment.submission}
                      onBack={() => setSelectedAssignmentId(null)}
                      onSubmit={(payload) => handleSubmitAssignment(selectedAssignment.assignment.id, payload)}
                      onUnsubmit={() => handleUnsubmitAssignment(selectedAssignment.assignment.id)}
                    />
                  </div>
                ) : assignmentItems.length > 0 ? (
                  assignmentItems.map(({ assignment, status }) => {
                    const pill = statusPill(status);
                    return (
                      <button key={assignment.id} type="button" className="sb-row" onClick={() => setSelectedAssignmentId(assignment.id)}>
                        <span className="sb-state-ico sb-state-open"><SbIcon name="task" /></span>
                        <span className="sb-row-copy">
                          <span className="sb-row-title">{assignment.title}</span>
                          <span className="sb-row-meta">{`Tenggat ${formatDate(assignment.deadline)}`}</span>
                        </span>
                        <span className={`sb-pill ${pill.tone}`}>{pill.label}</span>
                      </button>
                    );
                  })
                ) : (
                  <div className="sb-empty">Tidak ada tugas yang diterbitkan.</div>
                )}
              </>
            )}

            {activeTab === "quiz" && (
              <>
                <h2 className="sb-section-title">Kuis &amp; Nilai</h2>
                {renderQuiz.length > 0 ? (
                  <div className="sifora-app sb-legacy">{renderQuiz}</div>
                ) : (
                  <div className="sb-empty">Belum ada kuis. Kuis akan tampil setelah materi selesai dibaca.</div>
                )}
              </>
            )}
          </div>
        </div>
      </main>
      {toastNode}
    </div>
  );
}

export async function getServerSideProps(context: { req: import("http").IncomingMessage; resolvedUrl: string }) {
  const user = await getRequestUser(context.req);
  if (!user) return { redirect: { destination: loginLocation(context.resolvedUrl), permanent: false } };
  if (user.role !== "siswa") return { redirect: { destination: homeForRole(user.role), permanent: false } };
  return { props: { authUser: user } };
}
