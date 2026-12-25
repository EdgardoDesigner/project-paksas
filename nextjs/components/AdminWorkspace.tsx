import React, { useEffect, useMemo, useState } from "react";
import Topbar from "./Topbar";
import { ClassRoom, Student, useLmsStore, useTheme } from "../lib/lmsTypes";

type AdminUser = { id: string; role: "SUPER_ADMIN" | "GURU" | "SISWA"; identifier: string; email: string; fullName: string; isActive: boolean };
type AdminClass = { _id: string; name: string; subject: string };

export default function AdminWorkspace() {
  const { theme, toggleTheme } = useTheme();
  const { db, setDb, cls, toast, showToast } = useLmsStore();

  const [clsName, setClsName] = useState("");
  const [clsSub, setClsSub] = useState("");
  const [clsTeacher, setClsTeacher] = useState("");
  const [stName, setStName] = useState("");
  const [stNis, setStNis] = useState("");
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [accountRole, setAccountRole] = useState<AdminUser["role"]>("GURU");
  const [accountName, setAccountName] = useState("");
  const [accountIdentifier, setAccountIdentifier] = useState("");
  const [accountEmail, setAccountEmail] = useState("");
  const [accountPassword, setAccountPassword] = useState("");
  const [accountClassId, setAccountClassId] = useState("");
  const [adminClasses, setAdminClasses] = useState<AdminClass[]>([]);
  const [accountBusy, setAccountBusy] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [activeNav, setActiveNav] = useState("Ringkasan");

  async function loadUsers() {
    const response = await fetch("/api/admin/users");
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Daftar akun gagal dimuat.");
    setUsers(payload);
  }

  async function loadAdminClasses() {
    const response = await fetch("/api/admin/users?resource=classes");
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Daftar kelas gagal dimuat.");
    setAdminClasses(payload);
    if (!accountClassId && payload[0]?._id) setAccountClassId(payload[0]._id);
  }

  useEffect(() => { Promise.all([loadUsers(), loadAdminClasses()]).catch((error) => showToast(error.message, "warning")); }, []);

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

  async function handleCreateAccount(e: React.FormEvent) {
    e.preventDefault();
    setAccountBusy(true);
    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: accountRole, fullName: accountName, identifier: accountIdentifier, email: accountEmail || undefined, password: accountPassword, classId: accountRole === "SISWA" ? accountClassId : undefined }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Akun gagal dibuat.");
      setAccountName(""); setAccountIdentifier(""); setAccountEmail(""); setAccountPassword("");
      await loadUsers();
      showToast("Akun berhasil dibuat dan langsung tersimpan.");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Akun gagal dibuat.", "warning");
    } finally {
      setAccountBusy(false);
    }
  }

  return (
    <div className="sifora-app admin-ui">
      <Topbar
        theme={theme}
        onToggleTheme={toggleTheme}
        roleLabel="Panel Admin"
      />

      <div className={`admin-layout ${collapsed ? "is-collapsed" : ""}`}>
        <aside className="admin-sidebar" aria-label="Menu admin">
          <nav className="admin-nav">
            <span className="admin-nav-title">MENU ADMIN</span>
            {["Ringkasan", "Akun pengguna", "Kelas", "Siswa"].map((item) => (
              <button key={item} type="button" className={`admin-nav-item ${activeNav === item ? "is-active" : ""}`} aria-current={activeNav === item ? "page" : undefined} title={item} onClick={() => setActiveNav(item)}>
                <span className="ms ms-sm">{item === "Ringkasan" ? "bar_chart" : item === "Akun pengguna" ? "person" : item === "Kelas" ? "view_list" : "menu_book"}</span>
                <span>{item}</span>
              </button>
            ))}
            <button type="button" className="admin-nav-collapse" aria-expanded={!collapsed} aria-label={collapsed ? "Buka menu" : "Ciutkan menu"} onClick={() => setCollapsed((value) => !value)}>
              <span className="ms ms-sm">{collapsed ? "chevron_right" : "chevron_left"}</span><span>{collapsed ? "Buka menu" : "Ciutkan"}</span>
            </button>
          </nav>
        </aside>
        <main className="admin-main">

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
              <span className="pill">Database terhubung</span>
            </div>
          </div>
        </div>

        <section className="grid-2" aria-label="Kelola akun pengguna">
          <form className="card" onSubmit={handleCreateAccount}>
            <div className="card-title" style={{ marginBottom: 10 }}>Buat akun pengguna</div>
            <div className="field"><label htmlFor="account-role">Peran *</label><select id="account-role" value={accountRole} onChange={(e) => setAccountRole(e.target.value as AdminUser["role"])}><option value="GURU">Guru</option><option value="SISWA">Siswa</option><option value="SUPER_ADMIN">Admin</option></select></div>
            <div className="field"><label htmlFor="account-name">Nama lengkap *</label><input id="account-name" value={accountName} onChange={(e) => setAccountName(e.target.value)} minLength={2} maxLength={120} required /></div>
            <div className="field"><label htmlFor="account-identifier">NIS / ID login *</label><input id="account-identifier" value={accountIdentifier} onChange={(e) => setAccountIdentifier(e.target.value)} minLength={3} maxLength={80} required /></div>
            <div className="field"><label htmlFor="account-email">Email (opsional)</label><input id="account-email" type="email" value={accountEmail} onChange={(e) => setAccountEmail(e.target.value)} maxLength={254} placeholder="Otomatis dibuat jika kosong" /></div>
            <div className="field"><label htmlFor="account-password">Sandi *</label><input id="account-password" type="password" value={accountPassword} onChange={(e) => setAccountPassword(e.target.value)} minLength={12} maxLength={200} placeholder="Minimal 12 karakter" required /></div>
            {accountRole === "SISWA" && <div className="field"><label htmlFor="account-class">Kelas siswa *</label><select id="account-class" value={accountClassId} onChange={(e) => setAccountClassId(e.target.value)} required><option value="">Pilih kelas</option>{adminClasses.map((item) => <option key={item._id} value={item._id}>{item.name} — {item.subject}</option>)}</select></div>}
            <button type="submit" className="btn btn-primary" style={{ width: "100%" }} disabled={accountBusy}>{accountBusy ? "Membuat akun…" : "Buat akun"}</button>
          </form>
          <section className="card">
            <div className="card-title" style={{ marginBottom: 10 }}>Akun terbaru</div>
            <div className="table-wrap"><table><thead><tr><th>Nama</th><th>Peran</th><th>NIS / ID</th></tr></thead><tbody>{users.slice(0, 8).map((user) => <tr key={user.id}><td>{user.fullName}</td><td>{user.role === "SUPER_ADMIN" ? "Admin" : user.role === "GURU" ? "Guru" : "Siswa"}</td><td>{user.identifier}</td></tr>)}{users.length === 0 && <tr><td colSpan={3}>Belum ada akun.</td></tr>}</tbody></table></div>
          </section>
        </section>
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
        </main>
      </div>

      <div className={`toast ${toast.show ? "show" : ""}`}>
        <span className="ms ms-sm">{toast.icon}</span>
        <span>{toast.msg}</span>
      </div>
    </div>
  );
}

