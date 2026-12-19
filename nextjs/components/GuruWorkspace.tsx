import React, { useEffect, useMemo, useState } from "react";
import Topbar from "./Topbar";
import MediaRow from "./MediaRow";
import { Assignment, Chapter, Quiz, QuizQuestion, SubChapter, useLmsStore, useTheme } from "../lib/lmsTypes";

type GuruTab = "cek-tugas" | "bab" | "tugas" | "quiz" | "nilai";

interface DraftQuestion {
  id: string;
  question: string;
  opt0: string;
  opt1: string;
  opt2: string;
  correctIndex: number;
}

function makeEmptyQuestion(): DraftQuestion {
  return {
    id: "dq-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
    question: "",
    opt0: "",
    opt1: "",
    opt2: "",
    correctIndex: 0,
  };
}

export default function GuruWorkspace() {
  const { theme, toggleTheme } = useTheme();
  const { db, setDb, cls, toast, showToast } = useLmsStore();
  const [tab, setTab] = useState<GuruTab>("cek-tugas");

  // Cek Tugas drafts
  const [gradeDrafts, setGradeDrafts] = useState<Record<string, { score: string; note: string }>>({});
  const [dirtyGrades, setDirtyGrades] = useState<Record<string, string>>({});

  // Bab & Sub-bab mode toggle
  const [babMode, setBabMode] = useState<"bab" | "sub">("bab");
  const [chTitle, setChTitle] = useState("");
  const [chTime, setChTime] = useState("5 menit baca");
  const [chDesc, setChDesc] = useState("");
  const [chHi, setChHi] = useState("");
  const [chBody, setChBody] = useState("");
  const [chPhoto, setChPhoto] = useState("");
  const [chYt, setChYt] = useState("");

  const [subParent, setSubParent] = useState("");
  const [subTitle, setSubTitle] = useState("");
  const [subTime, setSubTime] = useState("4 menit baca");
  const [subDesc, setSubDesc] = useState("");
  const [subHi, setSubHi] = useState("");
  const [subBody, setSubBody] = useState("");
  const [subPhoto, setSubPhoto] = useState("");
  const [subYt, setSubYt] = useState("");

  // Tugas state
  const [asgTitle, setAsgTitle] = useState("");
  const [asgDeadline, setAsgDeadline] = useState("2026-12-25");
  const [asgInst, setAsgInst] = useState("");

  // Quiz Multi-Soal state
  const [qzTitle, setQzTitle] = useState("");
  const [qzDesc, setQzDesc] = useState("");
  const [qzText, setQzText] = useState("");
  const [qzPhoto, setQzPhoto] = useState("");
  const [qzYt, setQzYt] = useState("");
  const [qzQuestions, setQzQuestions] = useState<DraftQuestion[]>([makeEmptyQuestion()]);

  useEffect(() => {
    if (cls.chapters.length > 0 && !cls.chapters.some((c) => c.id === subParent)) {
      setSubParent(cls.chapters[0].id);
    }
  }, [cls.chapters, subParent]);

  const guruStats = useMemo(() => {
    const totalSlots = cls.students.length * 3;
    const filled = cls.students.reduce(
      (acc, s) =>
        acc + (["quizScore", "taskScore", "examScore"] as const).filter((k) => typeof s[k] === "number").length,
      0
    );
    const pct = totalSlots > 0 ? Math.round((filled / totalSlots) * 100) : 0;
    return { pct };
  }, [cls.students]);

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
    setAsgInst("");
    showToast("Tugas baru dipublikasikan ke kelas!");
  }

  function handleCreateQuiz(e: React.FormEvent) {
    e.preventDefault();
    if (!qzTitle.trim()) return;

    const validQuestions: QuizQuestion[] = qzQuestions
      .map((dq, idx) => {
        const opts = [dq.opt0.trim(), dq.opt1.trim(), dq.opt2.trim()].filter(Boolean);
        if (!dq.question.trim() || opts.length < 2) return null;
        return {
          id: "q-" + Date.now() + "-" + idx,
          question: dq.question.trim(),
          options: opts,
          correctIndex: Math.min(dq.correctIndex, opts.length - 1),
        };
      })
      .filter((q): q is QuizQuestion => q !== null);

    if (validQuestions.length === 0) {
      showToast("Isi minimal 1 soal lengkap dengan 2 opsi jawaban.", "warning");
      return;
    }

    const newQz: Quiz = {
      id: "qz-" + Date.now(),
      title: qzTitle.trim(),
      description: qzDesc.trim(),
      textBody: qzText.trim(),
      photoUrl: qzPhoto.trim(),
      youtubeUrl: qzYt.trim(),
      questions: validQuestions,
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
    setQzQuestions([makeEmptyQuestion()]);
    showToast(`Quiz dengan ${validQuestions.length} soal berhasil disimpan!`);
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

  const tabs: { id: GuruTab; icon: string; label: string }[] = [
    { id: "cek-tugas", icon: "fact_check", label: "Cek Tugas" },
    { id: "bab", icon: "menu_book", label: "Bab & Materi" },
    { id: "tugas", icon: "assignment_add", label: "Buat Tugas" },
    { id: "quiz", icon: "quiz", label: "Quiz Multi-Soal" },
    { id: "nilai", icon: "table_chart", label: "Nilai & CSV" },
  ];

  const activePreviewTitle = babMode === "bab" ? chTitle : subTitle;
  const activePreviewTime = babMode === "bab" ? chTime : subTime;
  const activePreviewDesc = babMode === "bab" ? chDesc : subDesc;
  const activePreviewHi = babMode === "bab" ? chHi : subHi;
  const activePreviewBody = babMode === "bab" ? chBody : subBody;
  const activePreviewPhoto = babMode === "bab" ? chPhoto : subPhoto;
  const activePreviewYt = babMode === "bab" ? chYt : subYt;

  return (
    <div className="sifora-app">
      <Topbar
        theme={theme}
        onToggleTheme={toggleTheme}
        roleLabel="Guru SINBAR"
      />

      <section className="hero">
        <div className="container hero-grid">
          <div>
            <div className="hero-kicker">
              <span className="ms ms-sm">co_present</span>
              <span>
                WORKSPACE GURU • {cls.name} ({cls.subject})
              </span>
            </div>
            <h1>Kelola Materi, Tugas & Quiz dengan Mudah</h1>
            <p>
              Setiap menu dipisahkan agar tidak membingungkan, lengkap dengan pratinjau langsung sebelum dipublikasikan.
            </p>
          </div>

          <div className="hero-box">
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 700 }}>
              <span>Kelengkapan Nilai Kelas</span>
              <span>{guruStats.pct}%</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${guruStats.pct}%` }} />
            </div>
            <div style={{ fontSize: 11.5, opacity: 0.88 }}>
              {cls.students.length} siswa • {cls.chapters.length} bab • {cls.assignments.length} tugas •{" "}
              {cls.quizzes.length} quiz
            </div>
          </div>
        </div>
      </section>

      <div className="container">
        <div className="tabs-bar">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`tab-btn ${tab === t.id ? "active" : ""}`}
              onClick={() => setTab(t.id)}
            >
              <span className="ms">{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        <main>
          {tab === "cek-tugas" && (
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
                          <h3 style={{ fontSize: 16, fontWeight: 800 }}>{a.title}</h3>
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
                                    <td style={{ maxWidth: 280 }}>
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
                                      <div style={{ fontSize: 12, color: "var(--text-body)", marginTop: 3 }}>
                                        {sub.answerText || (
                                          <span style={{ color: "var(--text-muted)" }}>Belum ada teks jawaban</span>
                                        )}
                                      </div>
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

          {tab === "bab" && (
            <div className="grid-2">
              <div className="card">
                <div className="card-head">
                  <div>
                    <div className="card-title">Buat Bab & Materi Artikel</div>
                    <div className="card-sub">Pilih buat Bab Baru atau tambah Sub-bab</div>
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${babMode === "bab" ? "btn-primary" : "btn-ghost"}`}
                      onClick={() => setBabMode("bab")}
                    >
                      Bab Baru
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${babMode === "sub" ? "btn-purple" : "btn-ghost"}`}
                      onClick={() => setBabMode("sub")}
                    >
                      Sub-bab
                    </button>
                  </div>
                </div>

                {babMode === "bab" ? (
                  <form onSubmit={handleCreateChapter}>
                    <div className="grid-2">
                      <div className="field">
                        <label>Judul Bab *</label>
                        <input
                          type="text"
                          placeholder="Contoh: Bab 3: Basis Data"
                          value={chTitle}
                          onChange={(e) => setChTitle(e.target.value)}
                          required
                        />
                      </div>
                      <div className="field">
                        <label>Estimasi Baca</label>
                        <input type="text" value={chTime} onChange={(e) => setChTime(e.target.value)} />
                      </div>
                    </div>
                    <div className="field">
                      <label>Ringkasan Singkat</label>
                      <input
                        type="text"
                        placeholder="Gambaran singkat isi bab"
                        value={chDesc}
                        onChange={(e) => setChDesc(e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label>Poin Penting (Kotak Sorotan)</label>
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
                        placeholder="Tulis penjelasan materi..."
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
                    <button type="submit" className="btn btn-primary" style={{ width: "100%" }}>
                      <span className="ms ms-sm">publish</span>
                      <span>Terbitkan Artikel Bab</span>
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleCreateSubChapter}>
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
                          placeholder="Contoh: Sub-bab 3.1: Tabel"
                          value={subTitle}
                          onChange={(e) => setSubTitle(e.target.value)}
                          required
                        />
                      </div>
                      <div className="field">
                        <label>Estimasi Baca</label>
                        <input type="text" value={subTime} onChange={(e) => setSubTime(e.target.value)} />
                      </div>
                    </div>
                    <div className="field">
                      <label>Ringkasan Singkat</label>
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
                    <button
                      type="submit"
                      className="btn btn-purple"
                      style={{ width: "100%" }}
                      disabled={cls.chapters.length === 0}
                    >
                      <span className="ms ms-sm">playlist_add</span>
                      <span>Tambah Sub-bab</span>
                    </button>
                  </form>
                )}
              </div>

              <div className="card">
                <div className="preview-label">
                  <span className="ms ms-sm">visibility</span>
                  <span>Pratinjau Tampilan Siswa</span>
                </div>
                <div className="preview-box">
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 6 }}>
                    <span className="badge b-blue">Sedang Dibaca</span>
                    {activePreviewTime && <span className="badge b-gray">{activePreviewTime}</span>}
                  </div>
                  <h3 style={{ fontSize: 17, fontWeight: 800, marginBottom: 4 }}>
                    {activePreviewTitle || "Judul Bab / Sub-bab akan tampil di sini"}
                  </h3>
                  <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
                    {activePreviewDesc || "Ringkasan singkat materi..."}
                  </p>
                  {activePreviewHi && (
                    <div className="article-callout">
                      <strong>Poin Penting:</strong> {activePreviewHi}
                    </div>
                  )}
                  <div className="article-body">
                    {activePreviewBody || "Isi artikel lengkap akan tampil rapi di kotak ini."}
                  </div>
                  <MediaRow
                    photoUrl={activePreviewPhoto}
                    youtubeUrl={activePreviewYt}
                    title={activePreviewTitle || "Pratinjau"}
                  />
                </div>
              </div>
            </div>
          )}

          {tab === "tugas" && (
            <div className="grid-2">
              <form className="card" onSubmit={handleCreateAssignment}>
                <div className="card-head">
                  <div>
                    <div className="card-title">Buat Tugas Baru</div>
                    <div className="card-sub">Khusus untuk membuat penugasan kelas {cls.name}</div>
                  </div>
                </div>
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
                <div className="field">
                  <label>Instruksi Tugas & Kriteria *</label>
                  <textarea
                    style={{ minHeight: 130 }}
                    placeholder="Jelaskan langkah mengerjakan tugas dan format pengumpulan..."
                    value={asgInst}
                    onChange={(e) => setAsgInst(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn btn-teal" style={{ width: "100%" }}>
                  <span className="ms ms-sm">add_task</span>
                  <span>Publikasikan Tugas</span>
                </button>
              </form>

              <div className="card">
                <div className="preview-label">
                  <span className="ms ms-sm">visibility</span>
                  <span>Pratinjau Kartu Tugas Siswa</span>
                </div>
                <div className="preview-box">
                  <div className="card-head" style={{ marginBottom: 6 }}>
                    <div>
                      <span className="badge b-orange">Belum Dikumpulkan</span>
                      <h3 style={{ fontSize: 16, fontWeight: 800, marginTop: 6 }}>
                        {asgTitle || "Judul Tugas akan tampil di sini"}
                      </h3>
                    </div>
                    <span className="badge b-purple">Tenggat: {asgDeadline || "-"}</span>
                  </div>
                  <p style={{ fontSize: 13.5, color: "var(--text-body)" }}>
                    {asgInst || "Instruksi lengkap tugas akan muncul di sini untuk dibaca siswa."}
                  </p>
                </div>
              </div>
            </div>
          )}

          {tab === "quiz" && (
            <div className="grid-2">
              <form className="card" onSubmit={handleCreateQuiz}>
                <div className="card-head">
                  <div>
                    <div className="card-title">Buat Quiz Multi-Soal</div>
                    <div className="card-sub">Tambahkan sebanyak mungkin soal dalam satu quiz</div>
                  </div>
                </div>

                <div className="grid-2">
                  <div className="field">
                    <label>Judul Quiz *</label>
                    <input
                      type="text"
                      placeholder="Contoh: Quiz 2: Dasar HTML"
                      value={qzTitle}
                      onChange={(e) => setQzTitle(e.target.value)}
                      required
                    />
                  </div>
                  <div className="field">
                    <label>Deskripsi</label>
                    <input
                      type="text"
                      placeholder="Deskripsi singkat"
                      value={qzDesc}
                      onChange={(e) => setQzDesc(e.target.value)}
                    />
                  </div>
                </div>

                <div className="field">
                  <label>Teks / Studi Kasus Pengantar (Opsional)</label>
                  <textarea
                    placeholder="Tulis pengantar atau studi kasus sebelum soal..."
                    value={qzText}
                    onChange={(e) => setQzText(e.target.value)}
                  />
                </div>

                <div className="grid-2">
                  <div className="field">
                    <label>URL Foto (Opsional)</label>
                    <input type="url" value={qzPhoto} onChange={(e) => setQzPhoto(e.target.value)} />
                  </div>
                  <div className="field">
                    <label>URL YouTube (Opsional)</label>
                    <input type="url" value={qzYt} onChange={(e) => setQzYt(e.target.value)} />
                  </div>
                </div>

                <div style={{ marginTop: 8, marginBottom: 12 }}>
                  <div className="card-head" style={{ marginBottom: 8 }}>
                    <strong style={{ fontSize: 13.5 }}>Daftar Soal ({qzQuestions.length})</strong>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setQzQuestions((prev) => [...prev, makeEmptyQuestion()])}
                    >
                      <span className="ms ms-sm">add</span>
                      <span>Tambah Soal</span>
                    </button>
                  </div>

                  <div style={{ display: "grid", gap: 12 }}>
                    {qzQuestions.map((dq, idx) => (
                      <div
                        key={dq.id}
                        style={{
                          padding: 12,
                          borderRadius: 12,
                          border: "1px solid var(--border)",
                          background: "var(--surface-soft)",
                        }}
                      >
                        <div className="card-head" style={{ marginBottom: 8 }}>
                          <strong style={{ fontSize: 13 }}>Soal #{idx + 1}</strong>
                          {qzQuestions.length > 1 && (
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() =>
                                setQzQuestions((prev) => prev.filter((item) => item.id !== dq.id))
                              }
                            >
                              Hapus
                            </button>
                          )}
                        </div>
                        <div className="field">
                          <label>Pertanyaan *</label>
                          <input
                            type="text"
                            placeholder="Tulis pertanyaan..."
                            value={dq.question}
                            onChange={(e) =>
                              setQzQuestions((prev) =>
                                prev.map((item) =>
                                  item.id === dq.id ? { ...item, question: e.target.value } : item
                                )
                              )
                            }
                            required
                          />
                        </div>
                        <div className="grid-3">
                          <div className="field">
                            <label>Opsi A *</label>
                            <input
                              type="text"
                              value={dq.opt0}
                              onChange={(e) =>
                                setQzQuestions((prev) =>
                                  prev.map((item) =>
                                    item.id === dq.id ? { ...item, opt0: e.target.value } : item
                                  )
                                )
                              }
                              required
                            />
                          </div>
                          <div className="field">
                            <label>Opsi B *</label>
                            <input
                              type="text"
                              value={dq.opt1}
                              onChange={(e) =>
                                setQzQuestions((prev) =>
                                  prev.map((item) =>
                                    item.id === dq.id ? { ...item, opt1: e.target.value } : item
                                  )
                                )
                              }
                              required
                            />
                          </div>
                          <div className="field">
                            <label>Opsi C</label>
                            <input
                              type="text"
                              value={dq.opt2}
                              onChange={(e) =>
                                setQzQuestions((prev) =>
                                  prev.map((item) =>
                                    item.id === dq.id ? { ...item, opt2: e.target.value } : item
                                  )
                                )
                              }
                            />
                          </div>
                        </div>
                        <div className="field" style={{ maxWidth: 200, marginBottom: 0 }}>
                          <label>Jawaban Benar</label>
                          <select
                            value={dq.correctIndex}
                            onChange={(e) =>
                              setQzQuestions((prev) =>
                                prev.map((item) =>
                                  item.id === dq.id
                                    ? { ...item, correctIndex: Number(e.target.value) }
                                    : item
                                )
                              )
                            }
                          >
                            <option value={0}>Opsi A</option>
                            <option value={1}>Opsi B</option>
                            <option value={2}>Opsi C</option>
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <button type="submit" className="btn btn-purple" style={{ width: "100%" }}>
                  <span className="ms ms-sm">save</span>
                  <span>Simpan Quiz ({qzQuestions.length} Soal)</span>
                </button>
              </form>

              <div className="card">
                <div className="preview-label">
                  <span className="ms ms-sm">visibility</span>
                  <span>Pratinjau Quiz Siswa</span>
                </div>
                <div className="preview-box">
                  <div className="card-head" style={{ marginBottom: 6 }}>
                    <div>
                      <h3 style={{ fontSize: 16, fontWeight: 800 }}>
                        {qzTitle || "Judul Quiz akan tampil di sini"}
                      </h3>
                      <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
                        {qzDesc || "Deskripsi singkat quiz..."}
                      </p>
                    </div>
                    <span className="badge b-purple">{qzQuestions.length} Soal</span>
                  </div>
                  {qzText && <div className="article-body">{qzText}</div>}
                  <MediaRow photoUrl={qzPhoto} youtubeUrl={qzYt} title={qzTitle || "Pratinjau Quiz"} />

                  <div style={{ marginTop: 12, display: "grid", gap: 10 }}>
                    {qzQuestions.map((dq, i) => (
                      <div
                        key={dq.id}
                        style={{
                          padding: 10,
                          borderRadius: 10,
                          border: "1px solid var(--border)",
                          background: "var(--surface)",
                        }}
                      >
                        <strong style={{ fontSize: 13 }}>
                          {i + 1}. {dq.question || "Pertanyaan belum diisi..."}
                        </strong>
                        <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>
                          {[dq.opt0, dq.opt1, dq.opt2]
                            .filter(Boolean)
                            .map((o, oi) => `${String.fromCharCode(65 + oi)}. ${o}`)
                            .join("  •  ") || "Opsi jawaban..."}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === "nilai" && (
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

      <nav className="bottom-nav cols-5">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`bottom-btn ${tab === t.id ? "active" : ""}`}
            onClick={() => setTab(t.id)}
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

