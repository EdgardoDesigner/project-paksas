import React, { useMemo, useState } from "react";
import { useTheme } from "../lib/lmsTypes";

export interface SubChapterItem {
  id: string;
  title: string;
  readTime?: string;
  description?: string;
  highlight?: string;
  articleBody: string;
  photoUrl?: string;
  youtubeUrl?: string;
  prerequisiteAssignmentId?: string | null;
}

export interface ChapterItem {
  id: string;
  title: string;
  readTime?: string;
  description?: string;
  highlight?: string;
  articleBody: string;
  photoUrl?: string;
  youtubeUrl?: string;
  prerequisiteAssignmentId?: string | null;
  subChapters?: SubChapterItem[];
}

export interface AssignmentItem {
  id: string;
  title: string;
  deadline: string;
  points?: number;
  teacherName?: string;
  instruction: string;
}

export interface SubmissionRecord {
  link?: string;
  answerText?: string;
  submittedAt?: string;
  score?: number | null;
  teacherNote?: string;
}

export interface QuizQuestionItem {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
}

export interface QuizItem {
  id: string;
  title: string;
  description?: string;
  textBody?: string;
  photoUrl?: string;
  youtubeUrl?: string;
  questions: QuizQuestionItem[];
}

export interface QuizResultRecord {
  answers: Record<string, number>;
  correctCount: number;
  totalQuestions: number;
  score: number;
  submittedAt: string;
}

type SiswaTab = "materi" | "tugas" | "quiz" | "nilai";

export interface StudentWorkspaceProps {
  classNameLabel?: string;
  subjectLabel?: string;
  teacherName?: string;
  studentName?: string;
  studentEmail?: string;
  chapters: ChapterItem[];
  assignments: AssignmentItem[];
  quizzes: QuizItem[];
  completedIds: Record<string, boolean>;
  submissions: Record<string, SubmissionRecord>;
  quizResults: Record<string, QuizResultRecord>;
  onCompleteStep: (stepId: string) => void;
  onSubmitAssignment: (
    assignmentId: string,
    payload: { link: string; answerText: string },
  ) => void;
  onUnsubmitAssignment: (assignmentId: string) => void;
  onSubmitQuiz: (quiz: QuizItem, answers: Record<string, number>) => void;
  onShowToast?: (message: string) => void;
}

interface FlatStep {
  id: string;
  kind: "chapter" | "subchapter";
  title: string;
  chapterTitle: string;
  readTime: string;
  description: string;
  highlight: string;
  articleBody: string;
  photoUrl: string;
  youtubeUrl: string;
  prerequisiteAssignmentId?: string | null;
}

function extractYoutubeId(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  try {
    const url = new URL(rawUrl.trim());
    if (url.hostname.includes("youtu.be")) {
      const id = url.pathname.replace("/", "").trim();
      return id || null;
    }
    if (url.hostname.includes("youtube.com")) {
      const v = url.searchParams.get("v");
      if (v) return v.trim();
      const parts = url.pathname.split("/").filter(Boolean);
      const embedIdx = parts.findIndex((p) => p === "embed" || p === "shorts");
      if (embedIdx >= 0 && parts[embedIdx + 1]) {
        return parts[embedIdx + 1].trim();
      }
    }
  } catch {
    return null;
  }
  return null;
}

function MediaShowcase({
  photoUrl,
  youtubeUrl,
  title,
}: {
  photoUrl?: string;
  youtubeUrl?: string;
  title: string;
}) {
  const cleanPhoto = (photoUrl || "").trim();
  const ytId = extractYoutubeId(youtubeUrl);
  const cleanYt = (youtubeUrl || "").trim();

  if (!cleanPhoto && !cleanYt) return null;

  return (
    <div className="my-6 grid grid-cols-1 gap-4 md:grid-cols-2">
      {cleanPhoto && (
        <figure className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60">
          <img
            src={cleanPhoto}
            alt={title}
            className="h-52 w-full object-cover"
            loading="lazy"
          />
        </figure>
      )}

      {cleanYt && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 dark:border-slate-800">
          {ytId ? (
            <div className="relative aspect-video w-full">
              <iframe
                src={`https://www.youtube.com/embed/${ytId}`}
                title={title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full border-0"
              />
            </div>
          ) : (
            <a
              href={cleanYt}
              target="_blank"
              rel="noreferrer"
              className="flex h-full min-h-[180px] flex-col justify-between gap-3 p-4 text-white transition hover:bg-slate-800/80"
            >
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-blue-600/90 px-3 py-1 text-xs font-bold">
                <span className="material-symbols-rounded text-base">
                  play_circle
                </span>
                Video Pembelajaran
              </span>
              <div>
                <p className="text-sm font-bold leading-snug">{title}</p>
                <p className="mt-1 break-all text-xs text-slate-300">
                  {cleanYt}
                </p>
              </div>
            </a>
          )}
        </div>
      )}
    </div>
  );
}

function BlogArticleBody({ body }: { body: string }) {
  const paragraphs = body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (paragraphs.length === 0) {
    return (
      <p className="text-sm italic text-slate-500 dark:text-slate-400">
        Belum ada isi artikel untuk bagian ini.
      </p>
    );
  }

  return (
    <div className="space-y-5 text-[15.5px] leading-[1.85] text-slate-700 dark:text-slate-200">
      {paragraphs.map((block, idx) => {
        if (block.startsWith("## ")) {
          return (
            <h2
              key={idx}
              className="pt-3 text-xl font-extrabold tracking-tight text-slate-900 dark:text-white"
            >
              {block.replace(/^##\s+/, "")}
            </h2>
          );
        }
        if (block.startsWith("### ")) {
          return (
            <h3
              key={idx}
              className="pt-2 text-lg font-bold text-slate-900 dark:text-white"
            >
              {block.replace(/^###\s+/, "")}
            </h3>
          );
        }
        return (
          <p key={idx} className="whitespace-pre-line">
            {block}
          </p>
        );
      })}
    </div>
  );
}

export default function StudentWorkspace({
  classNameLabel = "X RPL 1",
  subjectLabel = "Informatika",
  teacherName = "Guru Mapel",
  chapters,
  assignments,
  quizzes,
  completedIds,
  submissions,
  quizResults,
  onCompleteStep,
  onSubmitAssignment,
  onUnsubmitAssignment,
  onSubmitQuiz,
  onShowToast,
  studentName = "Siswa",
  studentEmail = "",
}: StudentWorkspaceProps) {
  const { theme, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<SiswaTab>("materi");
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string | null>(
    null,
  );
  const [activeQuizId, setActiveQuizId] = useState<string | null>(
    quizzes[0]?.id ?? null,
  );

  // Urutkan seluruh bab & sub-bab secara berurutan
  const steps = useMemo<FlatStep[]>(() => {
    const result: FlatStep[] = [];
    chapters.forEach((chapter) => {
      const subs = chapter.subChapters ?? [];
      if (subs.length > 0) {
        subs.forEach((sub) => {
          result.push({
            id: sub.id,
            kind: "subchapter",
            title: sub.title,
            chapterTitle: chapter.title,
            readTime: sub.readTime || "4 menit baca",
            description: sub.description || "",
            highlight: sub.highlight || "",
            articleBody: sub.articleBody,
            photoUrl: sub.photoUrl || "",
            youtubeUrl: sub.youtubeUrl || "",
            prerequisiteAssignmentId:
              sub.prerequisiteAssignmentId || chapter.prerequisiteAssignmentId,
          });
        });
      } else {
        result.push({
          id: chapter.id,
          kind: "chapter",
          title: chapter.title,
          chapterTitle: "Materi Bab",
          readTime: chapter.readTime || "5 menit baca",
          description: chapter.description || "",
          highlight: chapter.highlight || "",
          articleBody: chapter.articleBody,
          photoUrl: chapter.photoUrl || "",
          youtubeUrl: chapter.youtubeUrl || "",
          prerequisiteAssignmentId: chapter.prerequisiteAssignmentId,
        });
      }
    });
    return result;
  }, [chapters]);

  // Evaluasi status tiap langkah (bab/sub-bab awal harus selesai sebelum lanjut)
  const stepEvaluation = useMemo(() => {
    let previousCompleted = true;
    const map: Record<
      string,
      {
        status: "locked" | "unlocked" | "completed";
        reason?: string;
        blockingAssignment?: AssignmentItem;
      }
    > = {};

    steps.forEach((step) => {
      const isCompleted = Boolean(completedIds[step.id]);
      const prereqAssignment = step.prerequisiteAssignmentId
        ? assignments.find((a) => a.id === step.prerequisiteAssignmentId)
        : undefined;
      const prereqSub = prereqAssignment
        ? submissions[prereqAssignment.id]
        : undefined;
      const isPrereqMet = !prereqAssignment
        ? true
        : Boolean(
            prereqSub &&
              (prereqSub.link?.trim() ||
                prereqSub.answerText?.trim() ||
                prereqSub.submittedAt),
          );

      if (!previousCompleted) {
        map[step.id] = {
          status: "locked",
          reason:
            "Selesaikan bab atau sub-bab sebelumnya terlebih dahulu agar bagian ini terbuka.",
        };
      } else if (!isPrereqMet && prereqAssignment) {
        map[step.id] = {
          status: "locked",
          reason: `Kumpulkan "${prereqAssignment.title}" terlebih dahulu untuk membuka materi ini.`,
          blockingAssignment: prereqAssignment,
        };
      } else if (isCompleted) {
        map[step.id] = { status: "completed" };
      } else {
        map[step.id] = { status: "unlocked" };
      }

      previousCompleted = previousCompleted && isCompleted && isPrereqMet;
    });

    const totalCompleted = steps.filter(
      (s) => map[s.id]?.status === "completed",
    ).length;
    const progressPercent =
      steps.length > 0 ? Math.round((totalCompleted / steps.length) * 100) : 0;

    return { map, totalCompleted, progressPercent };
  }, [steps, completedIds, assignments, submissions]);

  const defaultStepId =
    steps.find((s) => stepEvaluation.map[s.id]?.status === "unlocked")?.id ||
    steps.find((s) => stepEvaluation.map[s.id]?.status === "completed")?.id ||
    steps[0]?.id ||
    null;

  const [selectedStepId, setSelectedStepId] = useState<string | null>(
    defaultStepId,
  );
  const currentStepId =
    selectedStepId && steps.some((s) => s.id === selectedStepId)
      ? selectedStepId
      : defaultStepId;

  const currentStepIndex = steps.findIndex((s) => s.id === currentStepId);
  const currentStep = currentStepIndex >= 0 ? steps[currentStepIndex] : null;
  const currentStepInfo = currentStep
    ? stepEvaluation.map[currentStep.id]
    : undefined;

  // Draft input pengumpulan tugas
  const [linkInputs, setLinkInputs] = useState<Record<string, string>>({});
  const [answerInputs, setAnswerInputs] = useState<Record<string, string>>({});

  // Draft jawaban quiz per quizId
  const [quizDrafts, setQuizDrafts] = useState<
    Record<string, Record<string, number>>
  >({});

  const selectedAssignment = useMemo(
    () => assignments.find((a) => a.id === selectedAssignmentId) || null,
    [assignments, selectedAssignmentId],
  );

  const activeQuiz = useMemo(
    () => quizzes.find((q) => q.id === activeQuizId) || quizzes[0] || null,
    [quizzes, activeQuizId],
  );

  function showMsg(message: string) {
    onShowToast?.(message);
  }

  function handleAssignmentSubmit(e: React.FormEvent, assignment: AssignmentItem) {
    e.preventDefault();
    const prev = submissions[assignment.id];
    const link = (linkInputs[assignment.id] ?? prev?.link ?? "").trim();
    const answerText = (
      answerInputs[assignment.id] ??
      prev?.answerText ??
      ""
    ).trim();

    if (!link && !answerText) {
      showMsg("Masukkan tautan tugas atau jawaban tertulis sebelum menyerahkan.");
      return;
    }

    onSubmitAssignment(assignment.id, { link, answerText });
    showMsg("Tugas berhasil diserahkan.");
  }

  function handleQuizSubmit(e: React.FormEvent, quiz: QuizItem) {
    e.preventDefault();
    const chosen = quizDrafts[quiz.id] ?? quizResults[quiz.id]?.answers ?? {};
    const hasUnanswered = quiz.questions.some(
      (q) => typeof chosen[q.id] !== "number",
    );
    if (hasUnanswered) {
      showMsg("Jawab semua pertanyaan quiz terlebih dahulu.");
      return;
    }
    onSubmitQuiz(quiz, chosen);
    showMsg("Quiz selesai. Nilai Anda langsung ditampilkan.");
  }

  const navItems: Array<{
    id: SiswaTab;
    label: string;
    icon: string;
    badge?: number;
  }> = [
    { id: "materi", label: "Materi", icon: "article" },
    {
      id: "tugas",
      label: "Tugas",
      icon: "assignment",
      badge: assignments.length,
    },
    { id: "quiz", label: "Quiz", icon: "quiz", badge: quizzes.length },
    { id: "nilai", label: "Nilai", icon: "grade" },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-24 text-slate-900 dark:bg-slate-950 dark:text-slate-100 md:pb-12">
      <header className="border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <a href="/siswa" className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-600/20">
              <span className="material-symbols-rounded">school</span>
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-extrabold text-slate-900 dark:text-white">SINBAR Siswa</span>
              <span className="hidden text-xs text-slate-500 sm:block dark:text-slate-400">Ruang belajar terarah</span>
            </span>
          </a>
          <div className="flex items-center gap-2">
            <button type="button" onClick={toggleTheme} className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800" aria-label={theme === "dark" ? "Aktifkan mode terang" : "Aktifkan mode gelap"}>
              <span className="material-symbols-rounded text-lg">{theme === "dark" ? "light_mode" : "dark_mode"}</span>
            </button>
            <a href="/profil" className="flex items-center gap-2 rounded-xl px-2 py-1.5 transition hover:bg-slate-100 dark:hover:bg-slate-800">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-blue-100 text-xs font-extrabold text-blue-700 dark:bg-blue-950 dark:text-blue-300">{studentName.slice(0, 1).toUpperCase()}</span>
              <span className="hidden max-w-[150px] text-left sm:block"><span className="block truncate text-xs font-bold text-slate-800 dark:text-slate-100">{studentName}</span><span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">{studentEmail || "Profil saya"}</span></span>
            </a>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-4 pt-5 sm:px-6">
        {/* Banner Kelas */}
        <section className="rounded-2xl bg-gradient-to-br from-slate-900 via-blue-900 to-blue-700 p-4 text-white shadow-lg sm:rounded-3xl sm:p-6">
          <div className="grid grid-cols-1 items-center gap-3 sm:gap-5 lg:grid-cols-12">
            <div className="space-y-2 lg:col-span-8">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-3 py-1 text-[11px] font-bold tracking-wide">
                <span className="material-symbols-rounded text-sm">school</span>
                <span>
                  {classNameLabel} • {subjectLabel}
                </span>
              </div>
              <h1 className="text-xl font-extrabold leading-tight tracking-tight sm:text-3xl">
                Ruang Belajar Siswa — {subjectLabel}
              </h1>
              <p className="hidden max-w-2xl text-sm leading-relaxed text-blue-100 sm:block">
                Baca materi artikel secara berurutan dari bab awal, kumpulkan
                tugas dengan rapi, dan lihat nilai quiz langsung setelah
                dikirim.
              </p>
            </div>

            <div className="rounded-xl border border-white/20 bg-white/10 p-3 backdrop-blur-sm sm:rounded-2xl sm:p-4 lg:col-span-4">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>Progres Materi Berurutan</span>
                <span>{stepEvaluation.progressPercent}%</span>
              </div>
              <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-300 to-emerald-400 transition-all duration-300"
                  style={{ width: `${stepEvaluation.progressPercent}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-blue-100">
                {stepEvaluation.totalCompleted} dari {steps.length} bagian
                selesai
              </p>
            </div>
          </div>
        </section>

        {/* Tab Navigasi Desktop */}
        <div
          className="mt-5 hidden grid-cols-4 gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:grid"
          role="tablist"
          aria-label="Navigasi Siswa"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.id !== "tugas") setSelectedAssignmentId(null);
                }}
                className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                  isActive
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                }`}
              >
                <span className="material-symbols-rounded text-lg">
                  {item.icon}
                </span>
                <span>{item.label}</span>
                {typeof item.badge === "number" && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* 1. TAB MATERI: BERURUTAN + TAMPILAN ARTIKEL ALA BLOGSPOT */}
        {activeTab === "materi" && (
          <div className="mt-5 grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
            {/* Daftar Bab & Sub-bab Berurutan */}
            <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:sticky lg:top-20 lg:col-span-4">
              <div className="mb-3 border-b border-slate-100 pb-3 dark:border-slate-800">
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Daftar Bab &amp; Sub-bab
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Selesaikan bagian aktif terlebih dahulu untuk membuka berikutnya
                </p>
              </div>

              {steps.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  Belum ada materi tersedia.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {steps.map((step, index) => {
                    const info = stepEvaluation.map[step.id];
                    const status = info?.status || "locked";
                    const isSelected = currentStep?.id === step.id;

                    const iconName =
                      status === "completed"
                        ? "check_circle"
                        : status === "locked"
                          ? "lock"
                          : "menu_book";

                    const iconColor =
                      status === "completed"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : status === "locked"
                          ? "text-slate-400"
                          : "text-blue-600 dark:text-blue-400";

                    return (
                      <button
                        key={step.id}
                        type="button"
                        onClick={() => setSelectedStepId(step.id)}
                        className={`flex w-full items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                          isSelected
                            ? "border-blue-500/40 bg-blue-50/80 dark:border-blue-500/40 dark:bg-blue-950/40"
                            : "border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/60"
                        }`}
                      >
                        <span
                          className={`material-symbols-rounded mt-0.5 text-lg ${iconColor}`}
                        >
                          {iconName}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="line-clamp-2 text-xs font-bold leading-snug text-slate-900 dark:text-slate-100">
                            {index + 1}. {step.title}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                            <span>{step.chapterTitle}</span>
                            <span>•</span>
                            <span>{step.readTime}</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </aside>

            {/* Pembaca Artikel Gaya Blogspot */}
            <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8 lg:col-span-8">
              {!currentStep ? (
                <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  Pilih atau tambahkan bab materi untuk mulai membaca.
                </div>
              ) : (
                <div className="mx-auto max-w-[70ch]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                      {currentStep.chapterTitle} • {subjectLabel}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                        currentStepInfo?.status === "completed"
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300"
                          : currentStepInfo?.status === "locked"
                            ? "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                            : "bg-blue-100 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300"
                      }`}
                    >
                      <span className="material-symbols-rounded text-sm">
                        {currentStepInfo?.status === "completed"
                          ? "check_circle"
                          : currentStepInfo?.status === "locked"
                            ? "lock"
                            : "auto_stories"}
                      </span>
                      <span>
                        {currentStepInfo?.status === "completed"
                          ? "Selesai"
                          : currentStepInfo?.status === "locked"
                            ? "Terkunci"
                            : "Sedang Dipelajari"}
                      </span>
                    </span>
                  </div>

                  <h1 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                    {currentStep.title}
                  </h1>

                  <div className="mt-3 flex flex-wrap items-center gap-4 border-b border-slate-100 pb-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="material-symbols-rounded text-sm">
                        schedule
                      </span>
                      {currentStep.readTime}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="material-symbols-rounded text-sm">
                        person
                      </span>
                      {teacherName}
                    </span>
                  </div>

                  {currentStepInfo?.status === "locked" ? (
                    <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-800/40 sm:flex-row sm:items-start">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                        <span className="material-symbols-rounded text-xl">
                          lock
                        </span>
                      </div>
                      <div className="space-y-2">
                        <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                          Materi Ini Belum Terbuka
                        </h2>
                        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                          {currentStepInfo.reason}
                        </p>
                        {currentStepInfo.blockingAssignment && (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab("tugas");
                              setSelectedAssignmentId(
                                currentStepInfo.blockingAssignment!.id,
                              );
                            }}
                            className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-700"
                          >
                            <span className="material-symbols-rounded text-sm">
                              assignment
                            </span>
                            <span>
                              Kerjakan:{" "}
                              {currentStepInfo.blockingAssignment.title}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <>
                      {currentStep.description && (
                        <p className="mt-5 text-base font-medium leading-relaxed text-slate-600 dark:text-slate-300">
                          {currentStep.description}
                        </p>
                      )}

                      <MediaShowcase
                        photoUrl={currentStep.photoUrl}
                        youtubeUrl={currentStep.youtubeUrl}
                        title={currentStep.title}
                      />

                      {currentStep.highlight && (
                        <div className="my-6 flex items-start gap-3 rounded-2xl border-l-4 border-blue-600 bg-blue-50/80 p-4 dark:border-blue-400 dark:bg-blue-950/35">
                          <span className="material-symbols-rounded mt-0.5 text-lg text-blue-600 dark:text-blue-400">
                            lightbulb
                          </span>
                          <div className="space-y-1">
                            <div className="text-xs font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                              Poin Penting
                            </div>
                            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                              {currentStep.highlight}
                            </p>
                          </div>
                        </div>
                      )}

                      <div className="mt-5">
                        <BlogArticleBody body={currentStep.articleBody} />
                      </div>

                      {currentStepInfo?.status === "unlocked" && (
                        <div className="mt-7 flex flex-col gap-3 rounded-2xl border border-emerald-200/70 bg-emerald-50/60 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/25 sm:flex-row sm:items-center sm:justify-between">
                          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            Sudah selesai membaca artikel ini? Tandai selesai
                            untuk membuka bab/sub-bab berikutnya.
                          </p>
                          <button
                            type="button"
                            onClick={() => onCompleteStep(currentStep.id)}
                            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
                          >
                            <span className="material-symbols-rounded text-base">
                              check
                            </span>
                            <span>Tandai Selesai</span>
                          </button>
                        </div>
                      )}

                      {currentStepInfo?.status === "completed" && (
                        <div className="mt-7 flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                          <span className="material-symbols-rounded text-lg">
                            check_circle
                          </span>
                          <span>
                            Bagian ini sudah selesai dan bab/sub-bab berikutnya
                            dapat diakses.
                          </span>
                        </div>
                      )}
                    </>
                  )}

                  {/* Navigasi Sebelumnya / Berikutnya */}
                  <div className="mt-8 flex items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
                    <button
                      type="button"
                      disabled={currentStepIndex <= 0}
                      onClick={() =>
                        currentStepIndex > 0 &&
                        setSelectedStepId(steps[currentStepIndex - 1].id)
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <span className="material-symbols-rounded text-base">
                        chevron_left
                      </span>
                      <span>Sebelumnya</span>
                    </button>

                    <button
                      type="button"
                      disabled={
                        currentStepIndex < 0 ||
                        currentStepIndex >= steps.length - 1
                      }
                      onClick={() =>
                        currentStepIndex < steps.length - 1 &&
                        setSelectedStepId(steps[currentStepIndex + 1].id)
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <span>Berikutnya</span>
                      <span className="material-symbols-rounded text-base">
                        chevron_right
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </article>
          </div>
        )}

        {/* 2. TAB TUGAS: SEDERHANA & RAPI ALA GOOGLE CLASSROOM */}
        {activeTab === "tugas" && (
          <div className="mt-5">
            {!selectedAssignment ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
                <div className="mb-4">
                  <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    Daftar Tugas Kelas
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Pilih tugas untuk melihat instruksi dan mengumpulkan
                    jawaban Anda
                  </p>
                </div>

                {assignments.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    Belum ada tugas di kelas ini.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {assignments.map((asg) => {
                      const sub = submissions[asg.id];
                      const isSubmitted = Boolean(
                        sub &&
                          (sub.link?.trim() ||
                            sub.answerText?.trim() ||
                            sub.submittedAt),
                      );
                      const statusLabel =
                        typeof sub?.score === "number"
                          ? `Sudah dinilai • Nilai ${sub.score}`
                          : isSubmitted
                            ? "Sudah diserahkan"
                            : "Belum diserahkan";

                      const statusStyle =
                        typeof sub?.score === "number"
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300"
                          : isSubmitted
                            ? "bg-blue-100 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300"
                            : "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300";

                      return (
                        <button
                          key={asg.id}
                          type="button"
                          onClick={() => setSelectedAssignmentId(asg.id)}
                          className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 text-left transition hover:border-blue-400 hover:bg-blue-50/40 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-blue-500/50"
                        >
                          <div className="flex min-w-0 items-center gap-3.5">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-950/80 dark:text-blue-400">
                              <span className="material-symbols-rounded text-xl">
                                {isSubmitted ? "task_alt" : "assignment"}
                              </span>
                            </div>
                            <div className="min-w-0">
                              <div className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                                {asg.title}
                              </div>
                              <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                Tenggat: {asg.deadline} •{" "}
                                {asg.points ?? 100} poin
                              </div>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <span
                              className={`hidden rounded-full px-3 py-1 text-xs font-bold sm:inline-flex ${statusStyle}`}
                            >
                              {statusLabel}
                            </span>
                            <span className="material-symbols-rounded text-slate-400">
                              chevron_right
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => setSelectedAssignmentId(null)}
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-blue-600 hover:underline dark:text-blue-400"
                >
                  <span className="material-symbols-rounded text-base">
                    arrow_back
                  </span>
                  <span>Kembali ke daftar tugas</span>
                </button>

                {(() => {
                  const sub = submissions[selectedAssignment.id];
                  const isSubmitted = Boolean(
                    sub &&
                      (sub.link?.trim() ||
                        sub.answerText?.trim() ||
                        sub.submittedAt),
                  );
                  const currentLink =
                    linkInputs[selectedAssignment.id] ?? sub?.link ?? "";
                  const currentAnswer =
                    answerInputs[selectedAssignment.id] ??
                    sub?.answerText ??
                    "";

                  return (
                    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
                      {/* Detail Instruksi Tugas */}
                      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-8">
                        <div className="text-xs font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                          TUGAS KELAS • {classNameLabel}
                        </div>
                        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                          {selectedAssignment.title}
                        </h1>

                        <div className="mt-3 flex flex-wrap items-center gap-3 border-b border-slate-100 pb-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                          <span className="font-bold text-slate-700 dark:text-slate-200">
                            {selectedAssignment.teacherName || teacherName}
                          </span>
                          <span>•</span>
                          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                            {selectedAssignment.points ?? 100} poin
                          </span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1">
                            <span className="material-symbols-rounded text-sm">
                              event
                            </span>
                            Tenggat: {selectedAssignment.deadline}
                          </span>
                        </div>

                        <div className="mt-5 space-y-2">
                          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                            Instruksi Tugas
                          </h2>
                          <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                            {selectedAssignment.instruction}
                          </p>
                        </div>
                      </section>

                      {/* Panel Pengumpulan Tugas */}
                      <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:sticky lg:top-20 lg:col-span-4">
                        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5 dark:border-slate-800">
                          <div>
                            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                              Tugas Anda
                            </h2>
                            <p
                              className={`mt-1 text-xs font-bold ${
                                typeof sub?.score === "number" || isSubmitted
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-amber-600 dark:text-amber-400"
                              }`}
                            >
                              {typeof sub?.score === "number"
                                ? "Sudah dinilai"
                                : isSubmitted
                                  ? "Sudah diserahkan"
                                  : "Belum diserahkan"}
                            </p>
                          </div>

                          {typeof sub?.score === "number" && (
                            <div className="rounded-xl bg-emerald-50 px-3 py-1.5 text-right dark:bg-emerald-950/60">
                              <span className="text-lg font-extrabold text-emerald-700 dark:text-emerald-300">
                                {sub.score}
                              </span>
                              <span className="text-xs font-semibold text-emerald-600/80 dark:text-emerald-400/80">
                                /{selectedAssignment.points ?? 100}
                              </span>
                            </div>
                          )}
                        </div>

                        {isSubmitted && (
                          <div className="mt-4 space-y-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-3.5 text-xs dark:border-emerald-900/60 dark:bg-emerald-950/30">
                            {sub?.submittedAt && (
                              <div className="text-slate-500 dark:text-slate-400">
                                Diserahkan: {sub.submittedAt}
                              </div>
                            )}
                            {sub?.link && (
                              <a
                                href={sub.link}
                                target="_blank"
                                rel="noreferrer"
                                className="flex items-center gap-1.5 break-all font-bold text-blue-600 hover:underline dark:text-blue-400"
                              >
                                <span className="material-symbols-rounded text-sm">
                                  link
                                </span>
                                <span>{sub.link}</span>
                              </a>
                            )}
                            {sub?.answerText && (
                              <p className="whitespace-pre-line leading-relaxed text-slate-700 dark:text-slate-200">
                                {sub.answerText}
                              </p>
                            )}
                            {sub?.teacherNote && (
                              <div className="border-t border-emerald-200/70 pt-2 dark:border-emerald-800/60">
                                <span className="font-bold text-emerald-700 dark:text-emerald-300">
                                  Catatan Guru:{" "}
                                </span>
                                <span className="text-slate-700 dark:text-slate-200">
                                  {sub.teacherNote}
                                </span>
                              </div>
                            )}
                          </div>
                        )}

                        {!isSubmitted ? (
                          <form
                            onSubmit={(e) =>
                              handleAssignmentSubmit(e, selectedAssignment)
                            }
                            className="mt-4 space-y-3.5"
                          >
                            <div>
                              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                                Tautan Tugas (Docs / Drive / GitHub)
                              </label>
                              <input
                                type="url"
                                placeholder="https://..."
                                value={currentLink}
                                onChange={(e) =>
                                  setLinkInputs((prev) => ({
                                    ...prev,
                                    [selectedAssignment.id]: e.target.value,
                                  }))
                                }
                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                              />
                            </div>

                            <div>
                              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                                Jawaban / Catatan Tugas
                              </label>
                              <textarea
                                rows={4}
                                placeholder="Tuliskan jawaban atau ringkasan tugas..."
                                value={currentAnswer}
                                onChange={(e) =>
                                  setAnswerInputs((prev) => ({
                                    ...prev,
                                    [selectedAssignment.id]: e.target.value,
                                  }))
                                }
                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                              />
                            </div>

                            <button
                              type="submit"
                              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700"
                            >
                              <span className="material-symbols-rounded text-base">
                                send
                              </span>
                              <span>Serahkan Tugas</span>
                            </button>
                          </form>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              onUnsubmitAssignment(selectedAssignment.id);
                              showMsg("Pengiriman tugas dibatalkan.");
                            }}
                            className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            <span className="material-symbols-rounded text-base">
                              undo
                            </span>
                            <span>Batalkan Pengiriman</span>
                          </button>
                        )}
                      </aside>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        )}

        {/* 3. TAB QUIZ: LANGSUNG MUNCUL NILAI (TANPA PAPAN PERINGKAT) */}
        {activeTab === "quiz" && (
          <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <div className="mb-4">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Quiz Kelas
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Nilai langsung muncul setelah Anda mengirimkan jawaban
              </p>
            </div>

            {quizzes.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
                Belum ada quiz tersedia.
              </div>
            ) : (
              <div className="space-y-5">
                {quizzes.length > 1 && (
                  <div className="flex flex-wrap gap-2">
                    {quizzes.map((qz) => {
                      const isPicked = activeQuiz?.id === qz.id;
                      return (
                        <button
                          key={qz.id}
                          type="button"
                          onClick={() => setActiveQuizId(qz.id)}
                          className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                            isPicked
                              ? "bg-blue-600 text-white"
                              : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          }`}
                        >
                          {qz.title}
                        </button>
                      );
                    })}
                  </div>
                )}

                {activeQuiz && (
                  <form
                    onSubmit={(e) => handleQuizSubmit(e, activeQuiz)}
                    className="space-y-5 rounded-2xl border border-slate-200 bg-slate-50/50 p-5 dark:border-slate-800 dark:bg-slate-800/30"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                          {activeQuiz.title}
                        </h3>
                        {activeQuiz.description && (
                          <p className="text-sm text-slate-600 dark:text-slate-300">
                            {activeQuiz.description}
                          </p>
                        )}
                      </div>
                      <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-700 dark:bg-blue-950/70 dark:text-blue-300">
                        {activeQuiz.questions.length} Soal
                      </span>
                    </div>

                    {activeQuiz.textBody && (
                      <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm leading-relaxed text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                        {activeQuiz.textBody}
                      </div>
                    )}

                    <MediaShowcase
                      photoUrl={activeQuiz.photoUrl}
                      youtubeUrl={activeQuiz.youtubeUrl}
                      title={activeQuiz.title}
                    />

                    <div className="space-y-4">
                      {activeQuiz.questions.map((question, qIdx) => {
                        const chosen =
                          quizDrafts[activeQuiz.id]?.[question.id] ??
                          quizResults[activeQuiz.id]?.answers?.[question.id];
                        const hasResult = Boolean(quizResults[activeQuiz.id]);
                        const isCorrect =
                          hasResult && chosen === question.correctIndex;

                        return (
                          <div
                            key={question.id}
                            className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <p className="text-sm font-bold leading-snug text-slate-900 dark:text-white">
                                {qIdx + 1}. {question.question}
                              </p>
                              {hasResult && (
                                <span
                                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                    isCorrect
                                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300"
                                      : "bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300"
                                  }`}
                                >
                                  {isCorrect ? "Benar" : "Belum tepat"}
                                </span>
                              )}
                            </div>

                            <div className="mt-3 space-y-2">
                              {question.options.map((option, optIdx) => {
                                const checked = chosen === optIdx;
                                return (
                                  <label
                                    key={optIdx}
                                    className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition sm:text-sm ${
                                      checked
                                        ? "border-blue-500 bg-blue-50 text-blue-900 dark:border-blue-400 dark:bg-blue-950/40 dark:text-blue-200"
                                        : "border-slate-200 bg-slate-50/60 text-slate-700 hover:bg-slate-100/80 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-200"
                                    }`}
                                  >
                                    <input
                                      type="radio"
                                      name={`q-${activeQuiz.id}-${question.id}`}
                                      checked={checked}
                                      onChange={() =>
                                        setQuizDrafts((prev) => ({
                                          ...prev,
                                          [activeQuiz.id]: {
                                            ...(prev[activeQuiz.id] || {}),
                                            [question.id]: optIdx,
                                          },
                                        }))
                                      }
                                      className="h-4 w-4 accent-blue-600"
                                    />
                                    <span>{option}</span>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button
                        type="submit"
                        className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700 sm:text-sm"
                      >
                        <span className="material-symbols-rounded text-lg">
                          check_circle
                        </span>
                        <span>
                          {quizResults[activeQuiz.id]
                            ? "Kirim Ulang & Lihat Nilai"
                            : "Kirim Jawaban & Lihat Nilai"}
                        </span>
                      </button>

                      {quizResults[activeQuiz.id] && (
                        <div className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-extrabold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 sm:text-sm">
                          <span>
                            Nilai Anda: {quizResults[activeQuiz.id].score} / 100
                          </span>
                          <span className="font-semibold opacity-80">
                            ({quizResults[activeQuiz.id].correctCount} dari{" "}
                            {quizResults[activeQuiz.id].totalQuestions} jawaban
                            benar)
                          </span>
                        </div>
                      )}
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        )}

        {/* 4. TAB NILAI: REKAP NILAI TUGAS & QUIZ */}
        {activeTab === "nilai" && (
          <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <div className="mb-4">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Rekap Nilai Siswa
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ringkasan nilai quiz dan tugas pada kelas {classNameLabel}
              </p>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
                  <tr>
                    <th className="px-4 py-3 font-bold">Jenis</th>
                    <th className="px-4 py-3 font-bold">Judul</th>
                    <th className="px-4 py-3 font-bold">Status</th>
                    <th className="px-4 py-3 font-bold">Nilai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {quizzes.map((qz) => {
                    const res = quizResults[qz.id];
                    return (
                      <tr key={`qz-${qz.id}`}>
                        <td className="px-4 py-3 font-semibold text-blue-600 dark:text-blue-400">
                          Quiz
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">
                          {qz.title}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          {res
                            ? `${res.correctCount}/${res.totalQuestions} benar`
                            : "Belum dikerjakan"}
                        </td>
                        <td className="px-4 py-3 font-extrabold text-slate-900 dark:text-white">
                          {res ? `${res.score}` : "-"}
                        </td>
                      </tr>
                    );
                  })}

                  {assignments.map((asg) => {
                    const sub = submissions[asg.id];
                    const isSub = Boolean(
                      sub &&
                        (sub.link?.trim() ||
                          sub.answerText?.trim() ||
                          sub.submittedAt),
                    );
                    return (
                      <tr key={`asg-${asg.id}`}>
                        <td className="px-4 py-3 font-semibold text-emerald-600 dark:text-emerald-400">
                          Tugas
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">
                          {asg.title}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          {typeof sub?.score === "number"
                            ? "Sudah dinilai"
                            : isSub
                              ? "Sudah diserahkan"
                              : "Belum diserahkan"}
                        </td>
                        <td className="px-4 py-3 font-extrabold text-slate-900 dark:text-white">
                          {typeof sub?.score === "number" ? `${sub.score}` : "-"}
                        </td>
                      </tr>
                    );
                  })}

                  {quizzes.length === 0 && assignments.length === 0 && (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-6 text-center text-slate-500 dark:text-slate-400"
                      >
                        Belum ada data nilai untuk ditampilkan.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Navigation Khusus Mobile */}
      <nav
        className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-4 border-t border-slate-200 bg-white/95 px-2 py-1.5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 md:hidden"
        aria-label="Navigasi Bawah Siswa"
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                if (item.id !== "tugas") setSelectedAssignmentId(null);
              }}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition ${
                isActive
                  ? "bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              <span className="material-symbols-rounded text-xl">
                {item.icon}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
