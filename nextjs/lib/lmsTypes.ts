import { useEffect, useRef, useState } from "react";

export type RoleMode = "siswa" | "guru" | "admin";
export type ThemeMode = "light" | "dark";

export interface SubChapter {
  id: string;
  title: string;
  readTime: string;
  description: string;
  highlight: string;
  articleBody: string;
  photoUrl: string;
  youtubeUrl: string;
  /**
   * Tugas yang harus diserahkan sebelum sub-bab ini terbuka.
   * `undefined` = gunakan aturan fallback data lama; `null` = tanpa prasyarat.
   */
  prerequisiteAssignmentId?: string | null;
  prerequisiteQuizId?: string | null;
}

export interface Chapter {
  id: string;
  title: string;
  readTime: string;
  description: string;
  highlight: string;
  articleBody: string;
  photoUrl: string;
  youtubeUrl: string;
  subChapters: SubChapter[];
  /**
   * Tugas yang harus diserahkan sebelum bab ini terbuka.
   * `undefined` = gunakan aturan fallback data lama; `null` = tanpa prasyarat.
   */
  prerequisiteAssignmentId?: string | null;
  prerequisiteQuizId?: string | null;
}

export interface Attachment {
  id: string;
  name: string;
  url: string;
  kind?: "link" | "file" | "image";
}

export interface Assignment {
  id: string;
  title: string;
  deadline: string;
  instruction: string;
  /** Poin maksimal tugas. Default 100 bila tidak diisi guru. */
  points?: number;
  /** Tanggal tugas diposting (opsional, data lama belum punya). */
  createdAt?: string;
  /** Lampiran dari guru (link/file). */
  attachments?: Attachment[];
  /** Apakah pengumpulan setelah tenggat masih diterima. */
  allowLate?: boolean;
  materialId?: string;
}

export interface CommentEntry {
  id: string;
  author: string;
  role: "student" | "teacher";
  body: string;
  createdAt: string;
}

export interface AssignmentComments {
  classComments: CommentEntry[];
  privateComments: Record<string, CommentEntry[]>;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
}

export interface Quiz {
  id: string;
  title: string;
  description: string;
  textBody: string;
  photoUrl: string;
  youtubeUrl: string;
  questions: QuizQuestion[];
  materialId?: string;
}

export interface Student {
  id: string;
  nis: string;
  name: string;
  quizScore: number | null;
  taskScore: number | null;
  examScore: number | null;
}

export interface ClassRoom {
  id: string;
  name: string;
  subject: string;
  teacherName?: string;
  students: Student[];
  chapters: Chapter[];
  assignments: Assignment[];
  quizzes: Quiz[];
}

export interface Submission {
  id?: string;
  link?: string;
  answerText?: string;
  checklistDone?: boolean;
  /** Waktu kirim dalam format tampilan (kompatibel data lama). */
  submittedAt?: string;
  /** Waktu kirim ISO, dipakai untuk menghitung status terlambat. */
  submittedAtIso?: string;
  attachments?: Attachment[];
  score?: number | null;
  teacherNote?: string;
  feedback?: string;
}

export interface QuizAttemptResult {
  answers: Record<string, number>;
  correctCount: number;
  totalQuestions: number;
  score: number;
}

export interface LmsState {
  activeClassId: string;
  completedSubIds: Record<string, boolean>;
  quizAnswers: Record<string, QuizAttemptResult>;
  submissions: Record<string, Record<string, Submission>>;
  /** Komentar kelas & komentar pribadi per tugas. Opsional untuk data lama. */
  assignmentComments?: Record<string, AssignmentComments>;
  classes: ClassRoom[];
}

export const STORAGE_KEY = "sifora_lms_nextjs_v2";
export const THEME_KEY = "sifora_theme_v1";
export const AUTH_KEY = "sifora_auth_session_v1";
export const ACTIVE_STUDENT_ID = "st-1";

export interface AuthSession {
  name: string;
  email: string;
  role: RoleMode;
}

export function getSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (parsed && parsed.name && parsed.role) return parsed;
  } catch {
    // Ignore
  }
  return null;
}

export function saveSession(session: AuthSession): void {
  try {
    localStorage.setItem(AUTH_KEY, JSON.stringify(session));
  } catch {
    // Ignore
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(AUTH_KEY);
  } catch {
    // Ignore
  }
}

export function normalizeState(raw: unknown): LmsState {
  const def = getDefaultState();
  if (!raw || typeof raw !== "object") return def;
  const obj = raw as Partial<LmsState>;
  if (!Array.isArray(obj.classes) || obj.classes.length === 0) return def;

  const classes: ClassRoom[] = obj.classes.map((c) => ({
    ...c,
    students: Array.isArray(c.students) ? c.students : [],
    chapters: Array.isArray(c.chapters) ? c.chapters : [],
    assignments: Array.isArray(c.assignments) ? c.assignments : [],
    quizzes: Array.isArray(c.quizzes)
      ? c.quizzes.map((q) => {
          const legacy = q as unknown as {
            question?: string;
            options?: string[];
            correctIndex?: number;
          };
          const questions = Array.isArray(q.questions)
            ? q.questions
            : legacy.question
              ? [
                  {
                    id: "q-migrated",
                    question: legacy.question,
                    options: Array.isArray(legacy.options) ? legacy.options : ["Opsi A", "Opsi B"],
                    correctIndex: typeof legacy.correctIndex === "number" ? legacy.correctIndex : 0,
                  },
                ]
              : [];
          return { ...q, questions };
        })
      : [],
  }));

  return {
    activeClassId: obj.activeClassId || classes[0].id,
    completedSubIds: obj.completedSubIds || {},
    quizAnswers: obj.quizAnswers || {},
    submissions: obj.submissions || {},
    assignmentComments:
      obj.assignmentComments && typeof obj.assignmentComments === "object"
        ? obj.assignmentComments
        : {},
    classes,
  };
}

export function getDefaultState(): LmsState {
  return {
    activeClassId: "cls-1",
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
        teacherName: "Pak Budi Santoso",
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
            title: "Quiz 1: Logika Percabangan & Perulangan",
            description: "Uji pemahamanmu dengan 2 soal singkat sebelum lanjut.",
            textBody: "Aturan kasir: jika total >= 100.000 dapat diskon 10%, selain itu harga normal.",
            photoUrl: "",
            youtubeUrl: "",
            questions: [
              {
                id: "q-1",
                question: "Jika total belanja Rp95.000, maka hasilnya?",
                options: ["Mendapat diskon 10%", "Harga normal", "Gratis ongkir"],
                correctIndex: 1,
              },
              {
                id: "q-2",
                question: "Struktur apa yang digunakan untuk mengulang proses hingga syarat terpenuhi?",
                options: ["Percabangan IF", "Perulangan (Loop)", "Variabel konstan"],
                correctIndex: 1,
              },
            ],
          },
        ],
      },
    ],
  };
}

export function extractYT(url: string): string {
  if (!url) return "";
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return m ? m[1] : "";
}

export function useTheme() {
  const [theme, setTheme] = useState<ThemeMode>("light");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY) as ThemeMode | null;
      if (saved === "dark" || saved === "light") {
        setTheme(saved);
        document.documentElement.setAttribute("data-theme", saved);
        document.documentElement.classList.toggle("dark", saved === "dark");
      }
    } catch {
      // Ignore
    }
  }, []);

  function toggleTheme() {
    const next: ThemeMode = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Ignore
    }
  }

  return { theme, toggleTheme };
}

export function useLmsStore() {
  const [db, setDb] = useState<LmsState>(getDefaultState);
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState<{ msg: string; icon: string; show: boolean }>({
    msg: "",
    icon: "check_circle",
    show: false,
  });
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const res = await fetch("/api/lms/state");
        if (res.ok) {
          const json = (await res.json()) as { ok?: boolean; data?: LmsState | null };
          if (active && json?.data && Array.isArray(json.data.classes) && json.data.classes.length > 0) {
            setDb(normalizeState(json.data));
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
            setDb(normalizeState(parsed));
          }
        }
      } catch {
        // Ignore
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
      // Ignore
    }
    fetch("/api/lms/state", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(db),
    }).catch(() => {
      // Ignore offline errors
    });
  }, [db, hydrated]);

  function showToast(msg: string, icon = "check_circle") {
    setToast({ msg, icon, show: true });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 2600);
  }

  const cls = db.classes.find((c) => c.id === db.activeClassId) || db.classes[0];

  return { db, setDb, cls, toast, showToast };
}

