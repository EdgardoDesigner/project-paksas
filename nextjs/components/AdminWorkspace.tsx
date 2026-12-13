import React, { useMemo, useState } from "react";
import Topbar from "./Topbar";
import { ClassRoom, Student, getDefaultState, useLmsStore, useTheme } from "../lib/lmsTypes";

export default function AdminWorkspace() {
  const { theme, toggleTheme } = useTheme();
  const { db, setDb, cls, toast, showToast } = useLmsStore();

  const [clsName, setClsName] = useState("");
  const [clsSub, setClsSub] = useState("");
  const [clsTeacher, setClsTeacher] = useState("");
  const [stName, setStName] = useState("");
  const [stNis, setStNis] = useState("");

  const stats = useMemo(() => {
    const totalStudents = db.classes.reduce((acc, c) => acc + c.students.length, 0);
    const totalChapters = db.classes.reduce((acc, c) => acc + c.chapters.length, 0);
    const totalQuizzes = db.classes.reduce((acc, c) => acc + c.quizzes.length, 0);
    return {
      totalClasses: db.classes.length,
      totalStudents,
      totalChapters,
      totalQuizzes,
    };
  }, [db.classes]);

  function handleAddClass(e: React.FormEvent) {
    e.preventDefault();
    if (!clsName.trim() || !clsSub.trim()) return;
    const created: ClassRoom = {
      id: "cls-" + Date.now(),
      name: clsName.trim(),
      subject: clsSub.trim(),
      teacherName: clsTeacher.trim() || "Guru Mapel",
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
    setClsTeacher("");
    showToast(`Kelas ${created.name} berhasil ditambahkan!`);
  }

  function handleDeleteClass(id: string) {
    if (db.classes.length <= 1) {
      showToast("Minimal harus ada 1 kelas aktif.", "warning");
      return;
    }
    setDb((prev) => {
      const remaining = prev.classes.filter((c) => c.id !== id);
      return {
        ...prev,
        activeClassId: prev.activeClassId === id ? remaining[0].id : prev.activeClassId,
        classes: remaining,
      };
    });
    showToast("Kelas dihapus.");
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
    showToast(`Siswa ${newSt.name} ditambahkan ke ${cls.name}!`);
  }

  function handleRemoveStudent(studentId: string) {
    setDb((prev) => ({
      ...prev,
      classes: prev.classes.map((c) =>
        c.id === cls.id ? { ...c, students: c.students.filter((s) => s.id !== studentId) } : c
      ),
    }));
    showToast("Siswa dihapus dari kelas.");
  }

  function handleResetDemo() {
    setDb(getDefaultState());
    showToast("Data demo berhasil di-reset ke awal!");
  }

  return (
    <div className="sifora-app">
      <Topbar
        theme={theme}
        onToggleTheme={toggleTheme}
        roleLabel="Mode Super Admin"
      />

      <section className="hero">
        <div className="container hero-grid">
          <div>
            <div className="hero-kicker">
              <span className="ms ms-sm">admin_panel_settings</span>
              <span>PANEL SUPER ADMIN</span>
            </div>
            <h1>Pusat Kendali Kelas & Pengguna</h1>
            <p>Kelola seluruh kelas, guru pengampu, daftar siswa, dan sinkronisasi data SIFORA LMS.</p>
          </div>
          <div className="hero-box">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700 }}>Status Sistem</div>
                <div style={{ fontSize: 12, opacity: 0.88 }}>
                  {stats.totalClasses} Kelas • {stats.totalStudents} Siswa
                </div>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleResetDemo}>
                <span className="ms ms-sm">restart_alt</span>
                <span>Reset Demo</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="container">
        <div className="grid-4" style={{ marginBottom: 16 }}>
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="card-sub">Total Kelas</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: "var(--blue-600)" }}>{stats.totalClasses}</div>
          </div>
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="card-sub">Total Siswa</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: "var(--teal-600)" }}>{stats.totalStudents}</div>
          </div>
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="card-sub">Total Bab Materi</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: "var(--purple-600)" }}>{stats.totalChapters}</div>
          </div>
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="card-sub">Total Quiz</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: "var(--green-600)" }}>{stats.totalQuizzes}</div>
          </div>
        </div>

        <div className="grid-2">
          <form className="card" onSubmit={handleAddClass}>
            <div className="card-title" style={{ marginBottom: 10 }}>
              + Tambah Kelas Baru
            </div>
            <div className="field">
              <label>Nama Kelas *</label>
              <input
                type="text"
                placeholder="Contoh: XI RPL B"
                value={clsName}
                onChange={(e) => setClsName(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label>Mata Pelajaran *</label>
              <input
                type="text"
                placeholder="Contoh: Pemrograman Web"
                value={clsSub}
                onChange={(e) => setClsSub(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label>Guru Pengampu</label>
              <input
                type="text"
                placeholder="Contoh: Ibu Siti Aminah"
                value={clsTeacher}
                onChange={(e) => setClsTeacher(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: "100%" }}>
              <span className="ms ms-sm">add</span>
              <span>Buat Kelas</span>
            </button>
          </form>

          <form className="card" onSubmit={handleAddStudent}>
            <div className="card-title" style={{ marginBottom: 10 }}>
              + Tambah Siswa ke {cls.name}
            </div>
            <div className="field">
              <label>Nama Siswa *</label>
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
            <button type="submit" className="btn btn-navy" style={{ width: "100%" }}>
              <span className="ms ms-sm">person_add</span>
              <span>Tambah Siswa</span>
            </button>
          </form>
        </div>

        <div className="card">
          <div className="card-head">
            <div>
              <div className="card-title">Daftar Kelas Terdaftar</div>
              <div className="card-sub">Kelola kelas yang aktif di sistem</div>
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Kelas</th>
                  <th>Mata Pelajaran</th>
                  <th>Guru Pengampu</th>
                  <th>Siswa</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {db.classes.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.name}</strong>
                    </td>
                    <td>{c.subject}</td>
                    <td>{c.teacherName || "Guru Mapel"}</td>
                    <td>{c.students.length}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDeleteClass(c.id)}
                      >
                        Hapus
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <div>
              <div className="card-title">Daftar Siswa — {cls.name}</div>
              <div className="card-sub">Siswa yang terdaftar di kelas terpilih</div>
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>NIS</th>
                  <th>Nama Siswa</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {cls.students.length === 0 ? (
                  <tr>
                    <td colSpan={3} style={{ textAlign: "center", color: "var(--text-muted)" }}>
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
                      <td>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleRemoveStudent(s.id)}
                        >
                          Hapus
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className={`toast ${toast.show ? "show" : ""}`}>
        <span className="ms ms-sm">{toast.icon}</span>
        <span>{toast.msg}</span>
      </div>
    </div>
  );
}

