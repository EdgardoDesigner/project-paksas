import React, { useEffect, useMemo, useRef, useState } from "react";

export type RoleMode = "siswa" | "guru";
type SiswaTab = "materi" | "tugas" | "quiz";
type GuruTab = "cek-tugas" | "artikel" | "quiz-guru" | "kelas-siswa" | "nilai";

interface SubChapter {
  id: string;
  title: string;
  readTime: string;
  description: string;
  highlight: string;
  articleBody: string;
  photoUrl: string;
  youtubeUrl: string;
}

interface Chapter {
  id: string;
  title: string;
  readTime: string;
  description: string;
  highlight: string;
  articleBody: string;
  photoUrl: string;
  youtubeUrl: string;
  subChapters: SubChapter[];
}

interface Assignment {
  id: string;
  title: string;
  deadline: string;
  instruction: string;
}

interface Quiz {
  id: string;
  title: string;
  description: string;
  textBody: string;
  photoUrl: string;
  youtubeUrl: string;
  question: string;
  options: string[];
  correctIndex: number;
}

interface Student {
  id: string;
  nis: string;
  name: string;
  quizScore: number | null;
  taskScore: number | null;
  examScore: number | null;
}

interface ClassRoom {
  id: string;
  name: string;
  subject: string;
  students: Student[];
  chapters: Chapter[];
  assignments: Assignment[];
  quizzes: Quiz[];
}

interface Submission {
  link?: string;
  answerText?: string;
  checklistDone?: boolean;
  submittedAt?: string;
  score?: number | null;
  teacherNote?: string;
}

interface LmsState {
  activeClassId: string;
  siswaTab: SiswaTab;
  guruTab: GuruTab;
  completedSubIds: Record<string, boolean>;
  quizAnswers: Record<string, { chosen: number; isCorrect: boolean }>;
  submissions: Record<string, Record<string, Submission>>;
  classes: ClassRoom[];
}

const STORAGE_KEY = "sifora_lms_nextjs_v1";
const ACTIVE_STUDENT_ID = "st-1";

function getDefaultState(): LmsState {
  return {
    activeClassId: "cls-1",
    siswaTab: "materi",
    guruTab: "cek-tugas",
    completedSubIds: { "sub-1a": true },
    quizAnswers: {},
    submissions: {
      "asg-1": {
        "st-1": {
          link: "https://docs.google.com/document/d/contoh-tugas-alya",
          answerText:
            "Sudah menyertakan diagram alir percabangan diskon >= Rp100.000 dan contoh kasus belanja Rp150.000.",
          checklistDone: true,
          submittedAt: "2026-12-10 14:20",
          score: 90,
          teacherNote: "Alur percabangan sudah tepat dan jelas.",
        },
        "st-2": {
          link: "https://drive.google.com/file/d/contoh-tugas-bima",
          answerText: "Flowchart diskon kasir sudah dibuat sesuai langkah input-proses-output.",
          checklistDone: true,
          submittedAt: "2026-12-11 08:05",
          score: null,
          teacherNote: "",
        },
      },
    },
    classes: [
      {
        id: "cls-1",
        name: "X RPL 1",
        subject: "Informatika",
        students: [
          { id: "st-1", nis: "261001", name: "Alya Putri", quizScore: 92, taskScore: 90, examScore: 91 },
          { id: "st-2", nis: "261002", name: "Bima Satria", quizScore: 84, taskScore: null, examScore: 86 },
          { id: "st-3", nis: "261003", name: "Citra Dewi", quizScore: 95, taskScore: null, examScore: 94 },
        ],
        chapters: [
          {
            id: "ch-1",
            title: "Bab 1: Dasar Algoritma & Berpikir Komputasional",
            readTime: "6 menit baca",
            description: "Artikel panduan menyusun langkah logis dan memecah masalah kompleks.",
            highlight:
              "Kunci utama algoritma yang baik: jelas urutannya, terukur langkahnya, dan berhenti di kondisi akhir.",
            articleBody:
              "Dalam kehidupan sehari-hari, kita sering menyelesaikan masalah tanpa sadar menggunakan pola algoritma—misalnya menyusun jadwal belajar atau menghitung kembalian.\n\nSaat merancang solusi digital, pecah masalah besar menjadi bagian kecil (dekomposisi), lalu urutkan langkah dari input, proses percabangan/perulangan, hingga output.",
            photoUrl:
              "https://images.unsplash.com/photo-1515879218367-8466d910aaa4?auto=format&fit=crop&w=900&q=70",
            youtubeUrl: "https://www.youtube.com/watch?v=8mAITcxy710",
            subChapters: [
              {
                id: "sub-1a",
                title: "Sub-bab 1.1: Percabangan IF-ELSE",
                readTime: "4 menit baca",
                description: "Mengambil keputusan berdasarkan kondisi benar/salah.",
                highlight: "Gunakan kondisi yang saling melengkapi agar tidak ada kasus yang terlewat.",
                articleBody:
                  "Percabangan membantu program memilih jalur aksi. Misalnya, jika nilai >= 75 maka Lulus, selain itu Perlu Latihan Tambahan.",
                photoUrl: "",
                youtubeUrl: "",
              },
              {
                id: "sub-1b",
                title: "Sub-bab 1.2: Perulangan (Loop)",
                readTime: "4 menit baca",
                description: "Menjalankan proses berulang secara ringkas.",
                highlight: "Pastikan syarat berhenti perulangan selalu tercapai agar tidak terjadi infinite loop.",
                articleBody:
                  "Daripada menulis kode yang sama berulang kali, perulangan mengeksekusi blok instruksi selama syarat terpenuhi.",
                photoUrl: "",
                youtubeUrl: "",
              },
            ],
          },
          {
            id: "ch-2",
            title: "Bab 2: Struktur Data & Pengolahan Informasi",
            readTime: "5 menit baca",
            description: "Terbuka setelah Bab 1 dan seluruh sub-babnya ditandai selesai.",
            highlight: "Struktur data yang tepat membuat pencarian dan pengelolaan data lebih cepat.",
            articleBody:
              "Setelah memahami alur logika dan perulangan, kita menyimpan kumpulan data terstruktur menggunakan array atau daftar terurut.",
            photoUrl:
              "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=900&q=70",
            youtubeUrl: "https://www.youtube.com/watch?v=kqtD5dpn9C8",
            subChapters: [],
          },
        ],
        assignments: [
          {
            id: "asg-1",
            title: "Tugas 1: Rancangan Alur Kasir & Diskon",
            deadline: "2026-12-16",
            instruction:
              "Buat rancangan alur kasir (boleh diagram/dokumen/catatan) dengan aturan diskon 10% untuk belanja minimal Rp100.000, lalu kirim tautan dan ringkasan jawabanmu.",
          },
        ],
        quizzes: [
          {
            id: "qz-1",
            title: "Quiz 1: Logika Percabangan",
            description: "Uji pemahamanmu sebelum lanjut.",
            textBody: "Aturan: jika total >= 100.000 dapat diskon, selain itu normal.",
            photoUrl: "",
            youtubeUrl: "",
            question: "Jika total belanja Rp95.000, maka?",
            options: ["Mendapat diskon", "Harga normal", "Gratis ongkir"],
            correctIndex: 1,
          },
        ],
      },
    ],
  };
}

function extractYT(url: string): string {
  if (!url) return "";
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return m ? m[1] : "";
}

function MediaRow({ photoUrl, youtubeUrl, title }: { photoUrl: string; youtubeUrl: string; title: string }) {
  const ytId = extractYT(youtubeUrl);
  const [imgHidden, setImgHidden] = useState(false);

  if ((!photoUrl || imgHidden) && !ytId) return null;

  return (
    <div className="media-row">
      {photoUrl && !imgHidden && (
        <img src={photoUrl} alt={title} onError={() => setImgHidden(true)} />
      )}
      {ytId && (
        <div className="yt-box">
          <iframe src={`https://www.youtube.com/embed/${ytId}`} title={title} allowFullScreen />
        </div>
      )}
    </div>
  );
}

export default function SiforaLms({ initialRole = "siswa" }: { initialRole?: RoleMode }) {
  const [role, setRole] = useState<RoleMode>(initialRole);
  const [db, setDb] = useState<LmsState>(getDefaultState);
  const [hydrated, setHydrated] = useState(false);

  // Toast state
  const [toast, setToast] = useState<{ msg: string; icon: string; show: boolean }>({
    msg: "",
    icon: "check_circle",
    show: false,
  });
  const toastTimerRef = useRef<number | null>(null);

  // Dirty grades in Guru Nilai tab
  const [dirtyGrades, setDirtyGrades] = useState<Record<string, string>>({});

  // Local form states for Guru Cek Tugas
  const [gradeDrafts, setGradeDrafts] = useState<Record<string, { score: string; note: string }>>({});

  // Local form states for Siswa Tugas
  const [asgDrafts, setAsgDrafts] = useState<Record<string, { link: string; answerText: string; checklistDone: boolean }>>({});

  // Local form states for Siswa Quiz
  const [quizDrafts, setQuizDrafts] = useState<Record<string, number>>({});

  // Guru Artikel & Tugas form states
  const [chTitle, setChTitle] = useState("");
  const [chTime, setChTime] = useState("");
  const [chDesc, setChDesc] = useState("");
  const [chHi, setChHi] = useState("");
  const [chBody, setChBody] = useState("");
  const [chPhoto, setChPhoto] = useState("");
  const [chYt, setChYt] = useState("");

  const [subParent, setSubParent] = useState("");
  const [subTitle, setSubTitle] = useState("");
  const [subTime, setSubTime] = useState("");
  const [subDesc, setSubDesc] = useState("");
  const [subHi, setSubHi] = useState("");
  const [subBody, setSubBody] = useState("");
  const [subPhoto, setSubPhoto] = useState("");
  const [subYt, setSubYt] = useState("");

  const [asgTitle, setAsgTitle] = useState("");
  const [asgDeadline, setAsgDeadline] = useState("");
  const [asgInst, setAsgInst] = useState("");

  // Guru Quiz form states
  const [qzTitle, setQzTitle] = useState("");
  const [qzDesc, setQzDesc] = useState("");
  const [qzText, setQzText] = useState("");
  const [qzPhoto, setQzPhoto] = useState("");
  const [qzYt, setQzYt] = useState("");
  const [qzQuestion, setQzQuestion] = useState("");
  const [qzOpt0, setQzOpt0] = useState("");
  const [qzOpt1, setQzOpt1] = useState("");
  const [qzOpt2, setQzOpt2] = useState("");
  const [qzCorrect, setQzCorrect] = useState("0");

  // Guru Kelas & Siswa form states
  const [clsName, setClsName] = useState("");
  const [clsSub, setClsSub] = useState("");
  const [stName, setStName] = useState("");
  const [stNis, setStNis] = useState("");

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const res = await fetch("/api/lms/state");
        if (res.ok) {
          const json = (await res.json()) as { ok?: boolean; data?: LmsState | null };
          if (active && json?.data && Array.isArray(json.data.classes) && json.data.classes.length > 0) {
            setDb(json.data);
            setHydrated(true);
            return;
          }
        }
      } catch {
        // Fallback to localStorage
      }

      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as LmsState;
          if (active && parsed && Array.isArray(parsed.classes) && parsed.classes.length > 0) {
            setDb(parsed);
          }
        }
      } catch {
        // Ignore invalid storage
      }
      if (active) setHydrated(true);
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore quota errors
    }
    fetch("/api/lms/state", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(db),
    }).catch(() => {
      // Keep local state if offline
    });
  }, [db, hydrated]);

  const cls = useMemo(
    () => db.classes.find((c) => c.id === db.activeClassId) || db.classes[0],
    [db.classes, db.activeClassId]
  );

  useEffect(() => {
    if (cls.chapters.length > 0 && !cls.chapters.some((c) => c.id === subParent)) {
      setSubParent(cls.chapters[0].id);
    }
  }, [cls.chapters, subParent]);

  function showToast(msg: string, icon = "check_circle") {
    setToast({ msg, icon, show: true });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 2600);
  }

  const seq = useMemo(() => {
    const items: { id: string }[] = [];
    cls.chapters.forEach((ch) => {
      if (ch.subChapters.length > 0) {
        ch.subChapters.forEach((s) => items.push({ id: s.id }));
      } else {
        items.push({ id: ch.id });
      }
    });

    let prevDone = true;
    const unlockedMap: Record<string, boolean> = {};
    const doneMap: Record<string, boolean> = {};
    let doneCount = 0;

    items.forEach((it) => {
      const done = !!db.completedSubIds[it.id];
      unlockedMap[it.id] = prevDone;
      doneMap[it.id] = done;
      if (done) doneCount++;
      prevDone = prevDone && done;
    });

    const pct = items.length > 0 ? Math.round((doneCount / items.length) * 100) : 0;
    return { totalItems: items.length, doneCount, pct, unlockedMap, doneMap };
  }, [cls.chapters, db.completedSubIds]);

  const guruStats = useMemo(() => {
    const totalSlots = cls.students.length * 3;
    const filled = cls.students.reduce(
      (acc, s) => acc + (["quizScore", "taskScore", "examScore"] as const).filter((k) => typeof s[k] === "number").length,
      0
    );
    const pct = totalSlots > 0 ? Math.round((filled / totalSlots) * 100) : 0;
    return { pct };
  }, [cls.students]);

  function completeStep(id: string) {
    setDb((prev) => ({
      ...prev,
      completedSubIds: { ...prev.completedSubIds, [id]: true },
    }));
    showToast("Ditandai selesai! Bagian berikutnya kini terbuka.");
  }

  function handleStudentAssignmentSubmit(e: React.FormEvent, asgId: string) {
    e.preventDefault();
    const existing = db.submissions[asgId]?.[ACTIVE_STUDENT_ID];
    const draft = asgDrafts[asgId] ?? {
      link: existing?.link || "",
      answerText: existing?.answerText || "",
      checklistDone: !!existing?.checklistDone,
    };

    const link = draft.link.trim();
    const answerText = draft.answerText.trim();

    if (!link && !answerText) {
      showToast("Isi tautan tugas atau jawaban uraian dulu ya.", "warning");
      return;
    }
    if (!draft.checklistDone) {
      showToast("Centang checklist pengecekan mandiri sebelum mengirim.", "warning");
      return;
    }

    setDb((prev) => ({
      ...prev,
      submissions: {
        ...prev.submissions,
        [asgId]: {
          ...(prev.submissions[asgId] || {}),
          [ACTIVE_STUDENT_ID]: {
            ...(prev.submissions[asgId]?.[ACTIVE_STUDENT_ID] || {}),
            link,
            answerText,
            checklistDone: draft.checklistDone,
            submittedAt: new Date().toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }),
          },
        },
      },
    }));
    showToast("Tugas berhasil dikirim & siap diperiksa guru!");
  }

  function handleSubmitQuiz(e: React.FormEvent, qz: Quiz) {
    e.preventDefault();
    const chosen = quizDrafts[qz.id] ?? db.quizAnswers[qz.id]?.chosen;
    if (typeof chosen !== "number") {
      showToast("Pilih jawaban dulu ya.", "warning");
      return;
    }
    const isCorrect = chosen === qz.correctIndex;
    setDb((prev) => ({
      ...prev,
      quizAnswers: {
        ...prev.quizAnswers,
        [qz.id]: { chosen, isCorrect },
      },
    }));
    showToast(isCorrect ? "Jawaban tepat!" : "Jawaban tersimpan.");
  }

  function handleGradeSubmission(asgId: string, studentId: string) {
    const key = `${asgId}:${studentId}`;
    const existingSub = db.submissions[asgId]?.[studentId];
    const student = cls.students.find((s) => s.id === studentId);
    const draft = gradeDrafts[key] ?? {
      score:
        typeof existingSub?.score === "number"
          ? String(existingSub.score)
          : student?.taskScore !== null && student?.taskScore !== undefined
            ? String(student.taskScore)
            : "",
      note: existingSub?.teacherNote || "",
    };

    const rawScore = draft.score.trim();
    const numScore = rawScore === "" ? null : Math.max(0, Math.min(100, Number(rawScore)));
    const validScore = numScore !== null && !Number.isNaN(numScore) ? numScore : null;

    setDb((prev) => ({
      ...prev,
      submissions: {
        ...prev.submissions,
        [asgId]: {
          ...(prev.submissions[asgId] || {}),
          [studentId]: {
            ...(prev.submissions[asgId]?.[studentId] || {}),
            score: validScore,
            teacherNote: draft.note.trim(),
          },
        },
      },
      classes: prev.classes.map((c) =>
        c.id !== cls.id
          ? c
          : {
              ...c,
              students: c.students.map((s) =>
                s.id === studentId && validScore !== null ? { ...s, taskScore: validScore } : s
              ),
            }
      ),
    }));
    showToast("Pemeriksaan & nilai tugas siswa tersimpan!");
  }

  function handleCreateChapter(e: React.FormEvent) {
    e.preventDefault();
    if (!chTitle.trim() || !chBody.trim()) return;
    const newCh: Chapter = {
      id: "ch-" + Date.now(),
      title: chTitle.trim(),
      readTime: chTime.trim() || "5 menit baca",
      description: chDesc.trim(),
      highlight: chHi.trim(),
      articleBody: chBody.trim(),
      photoUrl: chPhoto.trim(),
      youtubeUrl: chYt.trim(),
      subChapters: [],
    };
    setDb((prev) => ({
      ...prev,
      classes: prev.classes.map((c) => (c.id === cls.id ? { ...c, chapters: [...c.chapters, newCh] } : c)),
    }));
    setChTitle("");
    setChTime("");
    setChDesc("");
    setChHi("");
    setChBody("");
    setChPhoto("");
    setChYt("");
    showToast("Artikel bab baru dipublikasikan!");
  }

  function handleCreateSubChapter(e: React.FormEvent) {
    e.preventDefault();
    if (!subParent || !subTitle.trim() || !subBody.trim()) return;
    const newSub: SubChapter = {
      id: "sub-" + Date.now(),
      title: subTitle.trim(),
      readTime: subTime.trim() || "4 menit baca",
      description: subDesc.trim(),
      highlight: subHi.trim(),
      articleBody: subBody.trim(),
      photoUrl: subPhoto.trim(),
      youtubeUrl: subYt.trim(),
    };
    setDb((prev) => ({
      ...prev,
      classes: prev.classes.map((c) =>
        c.id !== cls.id
          ? c
          : {
              ...c,
              chapters: c.chapters.map((ch) =>
                ch.id === subParent ? { ...ch, subChapters: [...ch.subChapters, newSub] } : ch
              ),
            }
      ),
    }));
    setSubTitle("");
    setSubTime("");
    setSubDesc("");
    setSubHi("");
    setSubBody("");
    setSubPhoto("");
    setSubYt("");
    showToast("Sub-bab artikel ditambahkan!");
  }

  function handleCreateAssignment(e: React.FormEvent) {
    e.preventDefault();
    if (!asgTitle.trim() || !asgInst.trim()) return;
    const newAsg: Assignment = {
      id: "asg-" + Date.now(),
      title: asgTitle.trim(),
      deadline: asgDeadline || "2026-12-25",
      instruction: asgInst.trim(),
    };
    setDb((prev) => ({
      ...prev,
      classes: prev.classes.map((c) => (c.id === cls.id ? { ...c, assignments: [...c.assignments, newAsg] } : c)),
    }));
    setAsgTitle("");
    setAsgDeadline("");
    setAsgInst("");
    showToast("Tugas baru ditambahkan ke kelas!");
  }

  function handleAddQuizGuru(e: React.FormEvent) {
    e.preventDefault();
    const opts = [qzOpt0.trim(), qzOpt1.trim(), qzOpt2.trim()].filter(Boolean);
    if (!qzTitle.trim() || !qzQuestion.trim() || opts.length < 2) return;
    const correctIndex = Math.min(Number(qzCorrect), opts.length - 1);
    const newQz: Quiz = {
      id: "qz-" + Date.now(),
      title: qzTitle.trim(),
      description: qzDesc.trim(),
      textBody: qzText.trim(),
      photoUrl: qzPhoto.trim(),
      youtubeUrl: qzYt.trim(),
      question: qzQuestion.trim(),
      options: opts,
      correctIndex,
    };
    setDb((prev) => ({
      ...prev,
      classes: prev.classes.map((c) => (c.id === cls.id ? { ...c, quizzes: [...c.quizzes, newQz] } : c)),
    }));
    setQzTitle("");
    setQzDesc("");
    setQzText("");
    setQzPhoto("");
    setQzYt("");
    setQzQuestion("");
    setQzOpt0("");
    setQzOpt1("");
    setQzOpt2("");
    setQzCorrect("0");
    showToast("Quiz baru ditambahkan!");
  }

  function handleAddClass(e: React.FormEvent) {
    e.preventDefault();
    if (!clsName.trim() || !clsSub.trim()) return;
    const created: ClassRoom = {
      id: "cls-" + Date.now(),
      name: clsName.trim(),
      subject: clsSub.trim(),
      students: [],
      chapters: [],
      assignments: [],
      quizzes: [],
    };
    setDb((prev) => ({
      ...prev,
      activeClassId: created.id,
      classes: [...prev.classes, created],
    }));
    setClsName("");
    setClsSub("");
    showToast(`Kelas ${created.name} dibuat!`);
  }

  function handleAddStudent(e: React.FormEvent) {
    e.preventDefault();
    if (!stName.trim()) return;
    const newSt: Student = {
      id: "st-" + Date.now(),
      nis: stNis.trim() || String(260000 + cls.students.length + 1),
      name: stName.trim(),
      quizScore: null,
      taskScore: null,
      examScore: null,
    };
    setDb((prev) => ({
      ...prev,
      classes: prev.classes.map((c) => (c.id === cls.id ? { ...c, students: [...c.students, newSt] } : c)),
    }));
    setStName("");
    setStNis("");
    showToast(`Siswa ${newSt.name} ditambahkan!`);
  }

  function saveGuruGrades() {
    setDb((prev) => ({
      ...prev,
      classes: prev.classes.map((c) => {
        if (c.id !== cls.id) return c;
        return {
          ...c,
          students: c.students.map((s) => {
            const updated = { ...s };
            (["quizScore", "taskScore", "examScore"] as const).forEach((field) => {
              const key = `${s.id}:${field}`;
              if (Object.prototype.hasOwnProperty.call(dirtyGrades, key)) {
                const val = dirtyGrades[key];
                const n = Number(val);
                updated[field] = val === "" || Number.isNaN(n) ? null : Math.max(0, Math.min(100, n));
              }
            });
            return updated;
          }),
        };
      }),
    }));
    setDirtyGrades({});
    showToast("Nilai tersimpan!");
  }

  function downloadGradesCSV() {
    const rows = [["NIS", "Nama Siswa", "Quiz", "Tugas", "Ujian"]];
    cls.students.forEach((s) =>
      rows.push([s.nis, s.name, String(s.quizScore ?? ""), String(s.taskScore ?? ""), String(s.examScore ?? "")])
    );
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nilai-${cls.name.toLowerCase().replace(/\s+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("CSV nilai diunduh!");
  }

  const siswaTabs: { id: SiswaTab; icon: string; label: string }[] = [
    { id: "materi", icon: "article", label: "Artikel Bab" },
    { id: "tugas", icon: "assignment_turned_in", label: `Tugas (${cls.assignments.length})` },
    { id: "quiz", icon: "quiz", label: `Quiz (${cls.quizzes.length})` },
  ];

  const guruTabs: { id: GuruTab; icon: string; label: string }[] = [
    { id: "cek-tugas", icon: "fact_check", label: "Cek Tugas" },
    { id: "artikel", icon: "post_add", label: "Buat Artikel & Tugas" },
    { id: "quiz-guru", icon: "help", label: "Beri Quiz" },
    { id: "kelas-siswa", icon: "group_add", label: "Kelas & Siswa" },
    { id: "nilai", icon: "table_chart", label: "Nilai & CSV" },
  ];

  return (
    <div className="sifora-app">
      <header className="topbar">
        <div className="topbar-inner">
          <a href="#top" className="brand" onClick={(e) => e.preventDefault()}>
            <div className="brand-badge">
              <span className="ms ms-fill ms-sm">menu_book</span>
            </div>
            <div>
              <div className="brand-title">SIFORA</div>
              <div className="brand-sub">Artikel Materi • Tugas • Nilai</div>
            </div>
          </a>

          <div className="topbar-controls">
            <select
              className="class-select"
              aria-label="Pilih Kelas"
              value={cls.id}
              onChange={(e) => {
                setDb((prev) => ({ ...prev, activeClassId: e.target.value }));
                setDirtyGrades({});
              }}
            >
              {db.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.subject}
                </option>
              ))}
            </select>

            <div className="mode-switch" role="tablist">
              <button
                type="button"
                className={`mode-btn ${role === "siswa" ? "active" : ""}`}
                onClick={() => setRole("siswa")}
              >
                <span className="ms ms-sm">school</span>
                <span>Siswa</span>
              </button>
              <button
                type="button"
                className={`mode-btn ${role === "guru" ? "active" : ""}`}
                onClick={() => setRole("guru")}
              >
                <span className="ms ms-sm">co_present</span>
                <span>Guru</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <section className="hero" id="top">
        <div className="container hero-grid">
          <div>
            <div className="hero-kicker">
              <span className="ms ms-sm">auto_awesome</span>
              <span>
                {role === "siswa" ? "MODE SISWA" : "MODE GURU"} • {cls.name} ({cls.subject})
              </span>
            </div>
            <h1>{role === "siswa" ? `Artikel & Tugas — ${cls.subject}` : `Workspace Guru — ${cls.name}`}</h1>
            <p>
              {role === "siswa"
                ? "Baca artikel berurutan, kerjakan quiz, lalu kirim tugasmu dengan lengkap."
                : "Periksa tugas siswa, tulis artikel materi, beri quiz, dan input nilai + unduh CSV."}
            </p>
          </div>

          <div className="hero-box">
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 700 }}>
              <span>{role === "siswa" ? "Progres Materi Berurutan" : "Kelengkapan Nilai Kelas"}</span>
              <span>{role === "siswa" ? seq.pct : guruStats.pct}%</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${role === "siswa" ? seq.pct : guruStats.pct}%` }} />
            </div>
            <div style={{ fontSize: 11.5, opacity: 0.88 }}>
              {role === "siswa"
                ? `${seq.doneCount}/${seq.totalItems} bagian selesai • ${cls.assignments.length} tugas`
                : `${cls.students.length} siswa • ${cls.assignments.length} tugas`}
            </div>
          </div>
        </div>
      </section>

      <div className="container">
        <div className="tabs-bar">
          {role === "siswa"
            ? siswaTabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`tab-btn ${db.siswaTab === t.id ? "active" : ""}`}
                  onClick={() => setDb((prev) => ({ ...prev, siswaTab: t.id }))}
                >
                  <span className="ms">{t.icon}</span>
                  <span>{t.label}</span>
                </button>
              ))
            : guruTabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`tab-btn ${db.guruTab === t.id ? "active" : ""}`}
                  onClick={() => setDb((prev) => ({ ...prev, guruTab: t.id }))}
                >
                  <span className="ms">{t.icon}</span>
                  <span>{t.label}</span>
                </button>
              ))}
        </div>

        <main>
          {role === "siswa" && db.siswaTab === "materi" && (
            <div className="card">
              <div className="card-head">
                <div>
                  <div className="card-title">Materi Artikel Berurutan</div>
                  <div className="card-sub">
                    Selesaikan bagian aktif terlebih dahulu untuk membuka bab/sub-bab berikutnya
                  </div>
                </div>
                <span className="badge b-blue">
                  <span className="ms ms-sm">menu_book</span>
                  <span>
                    {seq.doneCount}/{seq.totalItems} Selesai
                  </span>
                </span>
              </div>

              {cls.chapters.length === 0 ? (
                <div className="empty-state">Belum ada artikel materi di kelas ini.</div>
              ) : (
                cls.chapters.map((ch) => {
                  const hasSubs = ch.subChapters.length > 0;
                  const chDone = hasSubs
                    ? ch.subChapters.every((s) => !!seq.doneMap[s.id])
                    : !!seq.doneMap[ch.id];
                  const chUnlocked = hasSubs
                    ? ch.subChapters.some((s) => !!seq.unlockedMap[s.id])
                    : !!seq.unlockedMap[ch.id];

                  return (
                    <article
                      key={ch.id}
                      className={`chapter-card ${!chUnlocked ? "locked" : chDone ? "completed" : ""}`}
                    >
                      <div className="card-head" style={{ marginBottom: 6 }}>
                        <div>
                          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                            <span className={`badge ${!chUnlocked ? "b-gray" : chDone ? "b-green" : "b-blue"}`}>
                              <span className="ms ms-sm">
                                {!chUnlocked ? "lock" : chDone ? "check_circle" : "auto_stories"}
                              </span>
                              <span>{!chUnlocked ? "Terkunci" : chDone ? "Selesai" : "Sedang Dibaca"}</span>
                            </span>
                            {ch.readTime && (
                              <span className="badge b-gray">
                                <span className="ms ms-sm">schedule</span>
                                <span>{ch.readTime}</span>
                              </span>
                            )}
                          </div>
                          <h3 style={{ fontSize: 17, fontWeight: 800, color: "var(--navy-900)", marginTop: 7 }}>
                            {ch.title}
                          </h3>
                        </div>

                        {!hasSubs && chUnlocked && !chDone && (
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            onClick={() => completeStep(ch.id)}
                          >
                            <span className="ms ms-sm">check</span>
                            <span>Selesai Baca</span>
                          </button>
                        )}
                      </div>

                      {!chUnlocked ? (
                        <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
                          Selesaikan bab sebelumnya untuk membuka materi ini.
                        </p>
                      ) : (
                        <>
                          <p style={{ fontSize: 13, color: "var(--text-muted)" }}>{ch.description}</p>
                          {ch.highlight && (
                            <div className="article-callout">
                              <strong>Poin Penting:</strong> {ch.highlight}
                            </div>
                          )}
                          <div className="article-body">{ch.articleBody}</div>
                          <MediaRow photoUrl={ch.photoUrl} youtubeUrl={ch.youtubeUrl} title={ch.title} />
                        </>
                      )}

                      {hasSubs && (
                        <div className="sub-list">
                          {ch.subChapters.map((sub) => {
                            const unlocked = !!seq.unlockedMap[sub.id];
                            const done = !!seq.doneMap[sub.id];
                            return (
                              <div key={sub.id} className={`sub-item ${!unlocked ? "locked" : ""}`}>
                                <div className="card-head" style={{ marginBottom: 4 }}>
                                  <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
                                    <span
                                      className="ms ms-sm"
                                      style={{ color: !unlocked ? "#64748b" : done ? "#16a34a" : "#2563eb" }}
                                    >
                                      {!unlocked ? "lock" : done ? "check_circle" : "article"}
                                    </span>
                                    <strong style={{ fontSize: 14 }}>{sub.title}</strong>
                                    {sub.readTime && <span className="badge b-gray">{sub.readTime}</span>}
                                  </div>
                                  {!unlocked ? (
                                    <span className="badge b-gray">Terkunci</span>
                                  ) : done ? (
                                    <span className="badge b-green">Selesai</span>
                                  ) : (
                                    <button
                                      type="button"
                                      className="btn btn-success btn-sm"
                                      onClick={() => completeStep(sub.id)}
                                    >
                                      <span className="ms ms-sm">check</span>
                                      <span>Tandai Selesai</span>
                                    </button>
                                  )}
                                </div>

                                {unlocked ? (
                                  <>
                                    <p style={{ fontSize: 12.5, color: "var(--text-muted)" }}>{sub.description}</p>
                                    {sub.highlight && (
                                      <div className="article-callout">
                                        <strong>Poin Utama:</strong> {sub.highlight}
                                      </div>
                                    )}
                                    <div className="article-body">{sub.articleBody}</div>
                                    <MediaRow
                                      photoUrl={sub.photoUrl}
                                      youtubeUrl={sub.youtubeUrl}
                                      title={sub.title}
                                    />
                                  </>
                                ) : (
                                  <p style={{ fontSize: 12, color: "var(--text-muted)" }}>
                                    Selesaikan sub-bab sebelumnya untuk membaca bagian ini.
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          )}

          {role === "siswa" && db.siswaTab === "tugas" && (
            <div className="card">
              <div className="card-head">
                <div>
                  <div className="card-title">Pengerjaan & Pengumpulan Tugas</div>
                  <div className="card-sub">
                    Periksa instruksi, lengkapi jawaban/tautan, centang checklist, lalu kirim
                  </div>
                </div>
              </div>

              {cls.assignments.length === 0 ? (
                <div className="empty-state">Belum ada tugas di kelas ini.</div>
              ) : (
                cls.assignments.map((a) => {
                  const sub = db.submissions[a.id]?.[ACTIVE_STUDENT_ID];
                  const isSubmitted = !!(sub && (sub.link || sub.answerText));
                  const draft = asgDrafts[a.id] ?? {
                    link: sub?.link || "",
                    answerText: sub?.answerText || "",
                    checklistDone: !!sub?.checklistDone,
                  };

                  return (
                    <form
                      key={a.id}
                      className="chapter-card"
                      style={{ borderLeftColor: isSubmitted ? "var(--green-600)" : "var(--purple-600)" }}
                      onSubmit={(e) => handleStudentAssignmentSubmit(e, a.id)}
                    >
                      <div className="card-head" style={{ marginBottom: 6 }}>
                        <div>
                          <span className={`badge ${isSubmitted ? "b-green" : "b-orange"}`}>
                            <span className="ms ms-sm">{isSubmitted ? "task_alt" : "pending_actions"}</span>
                            <span>{isSubmitted ? "Sudah Dikumpulkan" : "Belum Dikumpulkan"}</span>
                          </span>
                          <h3 style={{ fontSize: 16, fontWeight: 800, color: "var(--navy-900)", marginTop: 6 }}>
                            {a.title}
                          </h3>
                        </div>
                        <span className="badge b-purple">
                          <span className="ms ms-sm">event</span>
                          <span>Tenggat: {a.deadline}</span>
                        </span>
                      </div>

                      <p style={{ fontSize: 13.5, color: "#334155" }}>{a.instruction}</p>

                      <div className="grid-2" style={{ marginTop: 12 }}>
                        <div className="field">
                          <label>Tautan Tugas (Google Docs / Drive / GitHub)</label>
                          <input
                            type="url"
                            placeholder="https://..."
                            value={draft.link}
                            onChange={(e) =>
                              setAsgDrafts((prev) => ({
                                ...prev,
                                [a.id]: { ...draft, link: e.target.value },
                              }))
                            }
                          />
                        </div>
                        <div className="field">
                          <label>Status Penilaian Guru</label>
                          <div
                            style={{
                              padding: "8px 11px",
                              border: "1px solid var(--border)",
                              borderRadius: 10,
                              background: "#f8fafc",
                              fontSize: 13,
                              fontWeight: 700,
                            }}
                          >
                            {sub && typeof sub.score === "number"
                              ? `Nilai: ${sub.score}/100 ${sub.teacherNote ? `— "${sub.teacherNote}"` : ""}`
                              : isSubmitted
                                ? "Menunggu pemeriksaan guru"
                                : "Belum dikirim"}
                          </div>
                        </div>
                      </div>

                      <div className="field">
                        <label>Jawaban Uraian / Ringkasan Pengerjaan</label>
                        <textarea
                          placeholder="Tuliskan penjelasan atau jawaban tugasmu di sini..."
                          value={draft.answerText}
                          onChange={(e) =>
                            setAsgDrafts((prev) => ({
                              ...prev,
                              [a.id]: { ...draft, answerText: e.target.value },
                            }))
                          }
                        />
                      </div>

                      <label className="option-item" style={{ marginBottom: 12 }}>
                        <input
                          type="checkbox"
                          checked={draft.checklistDone}
                          onChange={(e) =>
                            setAsgDrafts((prev) => ({
                              ...prev,
                              [a.id]: { ...draft, checklistDone: e.target.checked },
                            }))
                          }
                        />
                        <span>
                          Saya sudah memeriksa kembali tautan, teks jawaban, dan kesesuaian dengan instruksi tugas.
                        </span>
                      </label>

                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: 8,
                        }}
                      >
                        <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                          {sub?.submittedAt ? `Terakhir dikirim: ${sub.submittedAt}` : "Belum ada kiriman"}
                        </span>
                        <button type="submit" className={`btn ${isSubmitted ? "btn-primary" : "btn-purple"}`}>
                          <span className="ms ms-sm">send</span>
                          <span>{isSubmitted ? "Perbarui Kiriman Tugas" : "Kumpulkan Tugas"}</span>
                        </button>
                      </div>
                    </form>
                  );
                })
              )}
            </div>
          )}

          {role === "siswa" && db.siswaTab === "quiz" && (
            <div className="card">
              <div className="card-title" style={{ marginBottom: 12 }}>
                Quiz Interaktif
              </div>
              {cls.quizzes.length === 0 ? (
                <div className="empty-state">Belum ada quiz di kelas ini.</div>
              ) : (
                cls.quizzes.map((qz) => {
                  const ans = db.quizAnswers[qz.id];
                  const selected = quizDrafts[qz.id] ?? ans?.chosen;

                  return (
                    <form key={qz.id} className="chapter-card" onSubmit={(e) => handleSubmitQuiz(e, qz)}>
                      <h3 style={{ fontSize: 16, fontWeight: 800, color: "var(--navy-900)" }}>{qz.title}</h3>
                      <p style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 4 }}>{qz.description}</p>
                      {qz.textBody && <div className="article-body">{qz.textBody}</div>}
                      <MediaRow photoUrl={qz.photoUrl} youtubeUrl={qz.youtubeUrl} title={qz.title} />
                      <p style={{ fontWeight: 700, marginTop: 12 }}>{qz.question}</p>
                      <div className="option-list">
                        {qz.options.map((opt, i) => (
                          <label key={i} className="option-item">
                            <input
                              type="radio"
                              name={`qz-${qz.id}`}
                              checked={selected === i}
                              onChange={() => setQuizDrafts((prev) => ({ ...prev, [qz.id]: i }))}
                            />
                            <span>{opt}</span>
                          </label>
                        ))}
                      </div>
                      <div
                        style={{
                          marginTop: 12,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          flexWrap: "wrap",
                          gap: 10,
                        }}
                      >
                        <button type="submit" className="btn btn-purple">
                          <span className="ms ms-sm">send</span>
                          <span>Kirim Quiz</span>
                        </button>
                        {ans && (
                          <span className={`badge ${ans.isCorrect ? "b-green" : "b-orange"}`}>
                            {ans.isCorrect ? "Benar (100)" : "Belum Tepat (0)"}
                          </span>
                        )}
                      </div>
                    </form>
                  );
                })
              )}
            </div>
          )}

          {role === "guru" && db.guruTab === "cek-tugas" && (
            <div className="card">
              <div className="card-head">
                <div>
                  <div className="card-title">Pemeriksaan Tugas Siswa — {cls.name}</div>
                  <div className="card-sub">
                    Lihat kiriman tiap siswa, buka tautan/jawaban, beri nilai tugas & catatan
                  </div>
                </div>
              </div>

              {cls.assignments.length === 0 ? (
                <div className="empty-state">Belum ada tugas dibuat di kelas ini.</div>
              ) : (
                cls.assignments.map((a) => {
                  const subMap = db.submissions[a.id] || {};
                  const submittedCount = cls.students.filter((st) => {
                    const s = subMap[st.id];
                    return s && (s.link || s.answerText);
                  }).length;

                  return (
                    <div key={a.id} className="chapter-card" style={{ borderLeftColor: "var(--navy-800)" }}>
                      <div className="card-head">
                        <div>
                          <h3 style={{ fontSize: 16, fontWeight: 800, color: "var(--navy-900)" }}>{a.title}</h3>
                          <div className="card-sub">
                            Tenggat: {a.deadline} • {submittedCount}/{cls.students.length} siswa sudah mengumpulkan
                          </div>
                        </div>
                        <span className="badge b-blue">
                          <span className="ms ms-sm">fact_check</span>
                          <span>{submittedCount} Terkumpul</span>
                        </span>
                      </div>

                      <div className="table-wrap">
                        <table>
                          <thead>
                            <tr>
                              <th>Siswa</th>
                              <th>Status</th>
                              <th>Kiriman (Link & Jawaban)</th>
                              <th>Nilai (0–100)</th>
                              <th>Catatan</th>
                              <th>Aksi</th>
                            </tr>
                          </thead>
                          <tbody>
                            {cls.students.length === 0 ? (
                              <tr>
                                <td colSpan={6} style={{ textAlign: "center", color: "var(--text-muted)" }}>
                                  Belum ada siswa di kelas ini.
                                </td>
                              </tr>
                            ) : (
                              cls.students.map((st) => {
                                const sub = subMap[st.id] || {};
                                const hasSub = !!(sub.link || sub.answerText);
                                const key = `${a.id}:${st.id}`;
                                const draft = gradeDrafts[key] ?? {
                                  score:
                                    typeof sub.score === "number"
                                      ? String(sub.score)
                                      : st.taskScore !== null
                                        ? String(st.taskScore)
                                        : "",
                                  note: sub.teacherNote || "",
                                };

                                return (
                                  <tr key={st.id}>
                                    <td>
                                      <strong>{st.name}</strong>
                                      <br />
                                      <span style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
                                        NIS: {st.nis}
                                      </span>
                                    </td>
                                    <td>
                                      <span className={`badge ${hasSub ? "b-green" : "b-orange"}`}>
                                        {hasSub ? "Terkumpul" : "Belum"}
                                      </span>
                                    </td>
                                    <td style={{ maxWidth: 290 }}>
                                      {sub.link && (
                                        <div>
                                          <a
                                            href={sub.link}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            style={{ color: "var(--blue-600)", fontWeight: 700, fontSize: 12 }}
                                          >
                                            Buka Tautan Tugas ↗
                                          </a>
                                        </div>
                                      )}
                                      <div style={{ fontSize: 12, color: "#334155", marginTop: 3 }}>
                                        {sub.answerText || (
                                          <span style={{ color: "var(--text-muted)" }}>Belum ada teks jawaban</span>
                                        )}
                                      </div>
                                      {sub.submittedAt && (
                                        <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2 }}>
                                          Dikirim: {sub.submittedAt}
                                        </div>
                                      )}
                                    </td>
                                    <td>
                                      <input
                                        type="number"
                                        min={0}
                                        max={100}
                                        className="grade-in"
                                        value={draft.score}
                                        placeholder="-"
                                        onChange={(e) =>
                                          setGradeDrafts((prev) => ({
                                            ...prev,
                                            [key]: { ...draft, score: e.target.value },
                                          }))
                                        }
                                      />
                                    </td>
                                    <td>
                                      <input
                                        type="text"
                                        value={draft.note}
                                        placeholder="Catatan guru..."
                                        style={{ minWidth: 140 }}
                                        onChange={(e) =>
                                          setGradeDrafts((prev) => ({
                                            ...prev,
                                            [key]: { ...draft, note: e.target.value },
                                          }))
                                        }
                                      />
                                    </td>
                                    <td>
                                      <button
                                        type="button"
                                        className="btn btn-success btn-sm"
                                        onClick={() => handleGradeSubmission(a.id, st.id)}
                                      >
                                        <span className="ms ms-sm">check</span>
                                        <span>Simpan</span>
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {role === "guru" && db.guruTab === "artikel" && (
            <>
              <div className="grid-2">
                <form className="card" onSubmit={handleCreateChapter}>
                  <div className="card-title" style={{ marginBottom: 10 }}>
                    + Tulis Materi Gaya Artikel (Bab Baru)
                  </div>
                  <div className="grid-2">
                    <div className="field">
                      <label>Judul Bab / Artikel *</label>
                      <input
                        type="text"
                        placeholder="Contoh: Bab 3: Pengenalan Basis Data"
                        value={chTitle}
                        onChange={(e) => setChTitle(e.target.value)}
                        required
                      />
                    </div>
                    <div className="field">
                      <label>Estimasi Baca</label>
                      <input
                        type="text"
                        placeholder="Contoh: 6 menit baca"
                        value={chTime}
                        onChange={(e) => setChTime(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="field">
                    <label>Ringkasan / Deskripsi</label>
                    <input
                      type="text"
                      placeholder="Gambaran singkat isi artikel"
                      value={chDesc}
                      onChange={(e) => setChDesc(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label>Poin Penting / Highlight Kotak</label>
                    <input
                      type="text"
                      placeholder="Inti materi yang wajib diingat siswa"
                      value={chHi}
                      onChange={(e) => setChHi(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label>Isi Artikel Lengkap *</label>
                    <textarea
                      style={{ minHeight: 110 }}
                      placeholder="Tulis paragraf penjelasan materi ala artikel..."
                      value={chBody}
                      onChange={(e) => setChBody(e.target.value)}
                      required
                    />
                  </div>
                  <div className="grid-2">
                    <div className="field">
                      <label>URL Foto Ilustrasi</label>
                      <input
                        type="url"
                        placeholder="https://..."
                        value={chPhoto}
                        onChange={(e) => setChPhoto(e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label>URL Video YouTube</label>
                      <input
                        type="url"
                        placeholder="https://youtube.com/watch?v=..."
                        value={chYt}
                        onChange={(e) => setChYt(e.target.value)}
                      />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-primary">
                    <span className="ms ms-sm">publish</span>
                    <span>Terbitkan Artikel Bab</span>
                  </button>
                </form>

                <form className="card" onSubmit={handleCreateSubChapter}>
                  <div className="card-title" style={{ marginBottom: 10 }}>
                    + Tambah Sub-bab Artikel Berurutan
                  </div>
                  <div className="field">
                    <label>Pilih Bab Induk</label>
                    <select value={subParent} onChange={(e) => setSubParent(e.target.value)}>
                      {cls.chapters.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid-2">
                    <div className="field">
                      <label>Judul Sub-bab *</label>
                      <input
                        type="text"
                        placeholder="Contoh: Sub-bab 3.1: Tabel & Kolom"
                        value={subTitle}
                        onChange={(e) => setSubTitle(e.target.value)}
                        required
                      />
                    </div>
                    <div className="field">
                      <label>Estimasi Baca</label>
                      <input
                        type="text"
                        placeholder="4 menit baca"
                        value={subTime}
                        onChange={(e) => setSubTime(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="field">
                    <label>Deskripsi Singkat</label>
                    <input
                      type="text"
                      placeholder="Ringkasan sub-bab"
                      value={subDesc}
                      onChange={(e) => setSubDesc(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label>Poin Penting</label>
                    <input
                      type="text"
                      placeholder="Highlight utama sub-bab"
                      value={subHi}
                      onChange={(e) => setSubHi(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label>Isi Artikel Sub-bab *</label>
                    <textarea
                      style={{ minHeight: 95 }}
                      placeholder="Tulis penjelasan sub-bab..."
                      value={subBody}
                      onChange={(e) => setSubBody(e.target.value)}
                      required
                    />
                  </div>
                  <div className="grid-2">
                    <div className="field">
                      <label>URL Foto</label>
                      <input
                        type="url"
                        placeholder="https://..."
                        value={subPhoto}
                        onChange={(e) => setSubPhoto(e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label>URL Video YouTube</label>
                      <input
                        type="url"
                        placeholder="https://youtube.com/watch?v=..."
                        value={subYt}
                        onChange={(e) => setSubYt(e.target.value)}
                      />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-purple" disabled={cls.chapters.length === 0}>
                    <span className="ms ms-sm">playlist_add</span>
                    <span>Tambah Sub-bab</span>
                  </button>
                </form>
              </div>

              <form className="card" onSubmit={handleCreateAssignment}>
                <div className="card-title" style={{ marginBottom: 10 }}>
                  + Buat Tugas Baru untuk {cls.name}
                </div>
                <div className="grid-2">
                  <div className="field">
                    <label>Judul Tugas *</label>
                    <input
                      type="text"
                      placeholder="Contoh: Tugas 2: Studi Kasus Relasi"
                      value={asgTitle}
                      onChange={(e) => setAsgTitle(e.target.value)}
                      required
                    />
                  </div>
                  <div className="field">
                    <label>Tenggat Waktu</label>
                    <input type="date" value={asgDeadline} onChange={(e) => setAsgDeadline(e.target.value)} />
                  </div>
                </div>
                <div className="field">
                  <label>Instruksi Tugas & Kriteria *</label>
                  <textarea
                    placeholder="Jelaskan langkah mengerjakan tugas dan format pengumpulan..."
                    value={asgInst}
                    onChange={(e) => setAsgInst(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn btn-teal">
                  <span className="ms ms-sm">add_task</span>
                  <span>Publikasikan Tugas</span>
                </button>
              </form>
            </>
          )}

          {role === "guru" && db.guruTab === "quiz-guru" && (
            <form className="card" onSubmit={handleAddQuizGuru}>
              <div className="card-title" style={{ marginBottom: 10 }}>
                + Beri Quiz ke {cls.name}
              </div>
              <div className="grid-2">
                <div className="field">
                  <label>Judul Quiz *</label>
                  <input type="text" value={qzTitle} onChange={(e) => setQzTitle(e.target.value)} required />
                </div>
                <div className="field">
                  <label>Deskripsi</label>
                  <input type="text" value={qzDesc} onChange={(e) => setQzDesc(e.target.value)} />
                </div>
              </div>
              <div className="field">
                <label>Teks / Studi Kasus Soal</label>
                <textarea value={qzText} onChange={(e) => setQzText(e.target.value)} />
              </div>
              <div className="grid-2">
                <div className="field">
                  <label>URL Foto Soal</label>
                  <input type="url" value={qzPhoto} onChange={(e) => setQzPhoto(e.target.value)} />
                </div>
                <div className="field">
                  <label>URL Video YouTube Soal</label>
                  <input type="url" value={qzYt} onChange={(e) => setQzYt(e.target.value)} />
                </div>
              </div>
              <div className="field">
                <label>Pertanyaan *</label>
                <input type="text" value={qzQuestion} onChange={(e) => setQzQuestion(e.target.value)} required />
              </div>
              <div className="grid-3">
                <div className="field">
                  <label>Opsi A *</label>
                  <input type="text" value={qzOpt0} onChange={(e) => setQzOpt0(e.target.value)} required />
                </div>
                <div className="field">
                  <label>Opsi B *</label>
                  <input type="text" value={qzOpt1} onChange={(e) => setQzOpt1(e.target.value)} required />
                </div>
                <div className="field">
                  <label>Opsi C</label>
                  <input type="text" value={qzOpt2} onChange={(e) => setQzOpt2(e.target.value)} />
                </div>
              </div>
              <div className="field" style={{ maxWidth: 240 }}>
                <label>Jawaban Benar</label>
                <select value={qzCorrect} onChange={(e) => setQzCorrect(e.target.value)}>
                  <option value="0">Opsi A</option>
                  <option value="1">Opsi B</option>
                  <option value="2">Opsi C</option>
                </select>
              </div>
              <button type="submit" className="btn btn-purple">
                <span className="ms ms-sm">add_task</span>
                <span>Simpan Quiz</span>
              </button>
            </form>
          )}

          {role === "guru" && db.guruTab === "kelas-siswa" && (
            <div className="grid-2">
              <form className="card" onSubmit={handleAddClass}>
                <div className="card-title" style={{ marginBottom: 10 }}>
                  + Tambah Kelas
                </div>
                <div className="field">
                  <label>Nama Kelas</label>
                  <input
                    type="text"
                    placeholder="Contoh: XI RPL B"
                    value={clsName}
                    onChange={(e) => setClsName(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label>Mata Pelajaran</label>
                  <input
                    type="text"
                    placeholder="Contoh: Pemrograman Web"
                    value={clsSub}
                    onChange={(e) => setClsSub(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn btn-primary">
                  <span className="ms ms-sm">add</span>
                  <span>Buat Kelas</span>
                </button>
              </form>

              <form className="card" onSubmit={handleAddStudent}>
                <div className="card-title" style={{ marginBottom: 10 }}>
                  + Tambah Siswa ke {cls.name}
                </div>
                <div className="field">
                  <label>Nama Siswa</label>
                  <input
                    type="text"
                    placeholder="Contoh: Gilang Ramadhan"
                    value={stName}
                    onChange={(e) => setStName(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label>NIS</label>
                  <input
                    type="text"
                    placeholder="Contoh: 261050"
                    value={stNis}
                    onChange={(e) => setStNis(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn btn-navy">
                  <span className="ms ms-sm">person_add</span>
                  <span>Tambah Siswa</span>
                </button>
              </form>
            </div>
          )}

          {role === "guru" && db.guruTab === "nilai" && (
            <div className="card">
              <div className="card-head">
                <div>
                  <div className="card-title">Input Nilai & Unduh CSV — {cls.name}</div>
                  <div className="card-sub">Edit nilai Quiz, Tugas, dan Ujian lalu unduh file CSV</div>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button type="button" className="btn btn-teal" onClick={downloadGradesCSV}>
                    <span className="ms ms-sm">download</span>
                    <span>Unduh CSV</span>
                  </button>
                  <button type="button" className="btn btn-success" onClick={saveGuruGrades}>
                    <span className="ms ms-sm">save</span>
                    <span>Simpan Nilai</span>
                  </button>
                </div>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>NIS</th>
                      <th>Nama Siswa</th>
                      <th>Quiz</th>
                      <th>Tugas</th>
                      <th>Ujian</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cls.students.length === 0 ? (
                      <tr>
                        <td colSpan={5} style={{ textAlign: "center", color: "var(--text-muted)" }}>
                          Belum ada siswa di kelas ini.
                        </td>
                      </tr>
                    ) : (
                      cls.students.map((s) => (
                        <tr key={s.id}>
                          <td>{s.nis}</td>
                          <td>
                            <strong>{s.name}</strong>
                          </td>
                          {(["quizScore", "taskScore", "examScore"] as const).map((field) => {
                            const key = `${s.id}:${field}`;
                            const isDirty = Object.prototype.hasOwnProperty.call(dirtyGrades, key);
                            const val = isDirty ? dirtyGrades[key] : s[field] ?? "";
                            return (
                              <td key={field}>
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  className={`grade-in ${isDirty ? "dirty" : ""}`}
                                  value={val}
                                  onChange={(e) =>
                                    setDirtyGrades((prev) => ({ ...prev, [key]: e.target.value }))
                                  }
                                />
                              </td>
                            );
                          })}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>

      <nav className={`bottom-nav ${role === "siswa" ? "siswa-nav" : "guru-nav"}`}>
        {role === "siswa"
          ? siswaTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`bottom-btn ${db.siswaTab === t.id ? "active" : ""}`}
                onClick={() => setDb((prev) => ({ ...prev, siswaTab: t.id }))}
              >
                <span className="ms">{t.icon}</span>
                <span>{t.label.split(" ")[0]}</span>
              </button>
            ))
          : guruTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`bottom-btn ${db.guruTab === t.id ? "active" : ""}`}
                onClick={() => setDb((prev) => ({ ...prev, guruTab: t.id }))}
              >
                <span className="ms">{t.icon}</span>
                <span>{t.label.split(" ")[0]}</span>
              </button>
            ))}
      </nav>

      <div className={`toast ${toast.show ? "show" : ""}`}>
        <span className="ms ms-sm">{toast.icon}</span>
        <span>{toast.msg}</span>
      </div>
    </div>
  );
}

