import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import SbIcon, { SbIconName } from "./SbIcon";
import { clearSession, getSession, useTheme } from "../lib/lmsTypes";

type Role = "SUPER_ADMIN" | "GURU" | "SISWA";
type AdminUser = { id: string; role: Role; identifier: string; email: string; fullName: string; isActive: boolean };
type AdminClass = { _id: string; name: string; subject: string; academicTerm: string; teacherId: string; teacherName: string; studentCount: number; materialCount: number };
type AdminMaterial = { _id: string; title: string; description: string; className: string; isPublished: boolean; createdAt: number };
type View = "ringkasan" | "akun" | "kelas" | "materi";

const NAV: { id: View; label: string; short: string; icon: SbIconName; search: string }[] = [
  { id: "ringkasan", label: "Ringkasan", short: "Ringkasan", icon: "chart", search: "Cari akun, kelas, atau materi" },
  { id: "akun", label: "Akun pengguna", short: "Akun", icon: "user", search: "Cari nama, NIS/ID, atau email" },
  { id: "kelas", label: "Kelas", short: "Kelas", icon: "steps", search: "Cari kelas, mapel, atau guru" },
  { id: "materi", label: "Materi", short: "Materi", icon: "book", search: "Cari judul materi atau kelas" },
];
const ROLE_LABEL: Record<Role, string> = { SUPER_ADMIN: "Admin", GURU: "Guru", SISWA: "Siswa" };
const ROLE_TONE: Record<Role, string> = { SUPER_ADMIN: "sb-pill-orange", GURU: "sb-pill-green", SISWA: "sb-pill-blue" };

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || "Permintaan gagal.");
  return payload as T;
}
const post = (body: unknown): RequestInit => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export default function AdminWorkspace() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [adminName, setAdminName] = useState("Admin");
  const [view, setView] = useState<View>("ringkasan");
  const [collapsed, setCollapsed] = useState(false);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | Role>("ALL");
  const [toast, setToast] = useState({ show: false, msg: "" });
  const [busy, setBusy] = useState("");

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [classes, setClasses] = useState<AdminClass[]>([]);
  const [materials, setMaterials] = useState<AdminMaterial[]>([]);

  const [acc, setAcc] = useState({ role: "GURU" as Role, name: "", identifier: "", email: "", password: "", classId: "" });
  const [cls, setCls] = useState({ name: "", subject: "", term: "2026/2027 Ganjil", teacherId: "" });
  const [mat, setMat] = useState({ classId: "", title: "", description: "", youtube: "" });

  const notify = useCallback((msg: string) => {
    setToast({ show: true, msg });
    window.setTimeout(() => setToast((t) => ({ ...t, show: false })), 3200);
  }, []);

  const reload = useCallback(async () => {
    const [u, c, m] = await Promise.all([
      api<AdminUser[]>("/api/admin/users"),
      api<AdminClass[]>("/api/admin/users?resource=classes"),
      api<AdminMaterial[]>("/api/admin/users?resource=materials"),
    ]);
    setUsers(u); setClasses(c); setMaterials(m);
  }, []);

  useEffect(() => {
    setAdminName(getSession()?.name || "Admin");
    try { setCollapsed(localStorage.getItem("sinbar_admin_nav") === "1"); } catch { /* abaikan */ }
    reload().catch((e) => notify(e.message));
  }, [reload, notify]);
  useEffect(() => { setQuery(""); }, [view]);

  function toggleNav() {
    setCollapsed((c) => { try { localStorage.setItem("sinbar_admin_nav", c ? "0" : "1"); } catch { /* abaikan */ } return !c; });
  }
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    clearSession();
    router.replace("/login");
  }
  async function run(key: string, action: () => Promise<void>, ok: string) {
    setBusy(key);
    try { await action(); await reload(); notify(ok); } catch (e) { notify(e instanceof Error ? e.message : "Gagal."); } finally { setBusy(""); }
  }

  const teachers = users.filter((u) => u.role === "GURU" && u.isActive);
  const q = query.trim().toLowerCase();
  const has = (...v: (string | undefined)[]) => !q || v.some((x) => (x || "").toLowerCase().includes(q));
  const fUsers = users.filter((u) => (roleFilter === "ALL" || u.role === roleFilter) && has(u.fullName, u.identifier, u.email));
  const fClasses = classes.filter((c) => has(c.name, c.subject, c.teacherName));
  const fMaterials = materials.filter((m) => has(m.title, m.className));
  const stats = useMemo(() => [
    { label: "Total akun", value: users.length, icon: "user" as SbIconName },
    { label: "Total siswa", value: users.filter((u) => u.role === "SISWA").length, icon: "task" as SbIconName },
    { label: "Total kelas", value: classes.length, icon: "steps" as SbIconName },
    { label: "Total materi", value: materials.length, icon: "book" as SbIconName },
  ], [users, classes, materials]);
  const initials = adminName.split(" ").filter(Boolean).slice(0, 2).map((x) => x[0]?.toUpperCase()).join("") || "A";
  const current = NAV.find((n) => n.id === view)!;

  const userTable = (limit?: number) => {
    const rows = limit && !q ? fUsers.slice(0, limit) : fUsers;
    return (
      <div className="sb-ad-table"><table>
        <thead><tr><th>Nama</th><th>Peran</th><th>NIS / ID</th><th>Email</th></tr></thead>
        <tbody>
          {rows.map((u) => (
            <tr key={u.id}><td data-label="Nama"><strong>{u.fullName}</strong></td><td data-label="Peran"><span className={`sb-pill ${ROLE_TONE[u.role]}`}>{ROLE_LABEL[u.role]}</span></td><td data-label="NIS / ID">{u.identifier}</td><td data-label="Email">{u.email}</td></tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={4} className="sb-ad-empty">{q ? `Tidak ada akun untuk “${query}”.` : "Belum ada akun."}</td></tr>}
        </tbody>
      </table></div>
    );
  };
  const classTable = (
    <div className="sb-ad-table"><table>
      <thead><tr><th>Kelas</th><th>Mata pelajaran</th><th>Guru pengampu</th><th>Tahun ajaran</th><th>Siswa</th><th>Materi</th></tr></thead>
      <tbody>
        {fClasses.map((c) => (
          <tr key={c._id}><td data-label="Kelas"><strong>{c.name}</strong></td><td data-label="Mapel">{c.subject}</td><td data-label="Guru">{c.teacherName}</td><td data-label="Tahun ajaran">{c.academicTerm}</td><td data-label="Siswa">{c.studentCount}</td><td data-label="Materi">{c.materialCount}</td></tr>
        ))}
        {fClasses.length === 0 && <tr><td colSpan={6} className="sb-ad-empty">{q ? `Tidak ada kelas untuk “${query}”.` : "Belum ada kelas."}</td></tr>}
      </tbody>
    </table></div>
  );
  const materialTable = (
    <div className="sb-ad-table"><table>
      <thead><tr><th>Judul</th><th>Kelas</th><th>Status</th><th>Dibuat</th></tr></thead>
      <tbody>
        {fMaterials.map((m) => (
          <tr key={m._id}><td data-label="Judul"><strong>{m.title}</strong></td><td data-label="Kelas">{m.className}</td><td data-label="Status"><span className={`sb-pill ${m.isPublished ? "sb-pill-green" : "sb-pill-blue"}`}>{m.isPublished ? "Terbit" : "Draf"}</span></td><td data-label="Dibuat">{new Date(m.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</td></tr>
        ))}
        {fMaterials.length === 0 && <tr><td colSpan={4} className="sb-ad-empty">{q ? `Tidak ada materi untuk “${query}”.` : "Belum ada materi."}</td></tr>}
      </tbody>
    </table></div>
  );

  const accountForm = (
    <form className="sb-panel sb-ad-card" onSubmit={(e) => { e.preventDefault(); void run("acc", async () => {
      await api("/api/admin/users", post({ role: acc.role, fullName: acc.name, identifier: acc.identifier, email: acc.email || undefined, password: acc.password, classId: acc.role === "SISWA" ? acc.classId : undefined }));
      setAcc({ ...acc, name: "", identifier: "", email: "", password: "" });
    }, "Akun berhasil dibuat."); }}>
      <div><h2>Buat akun pengguna</h2><p className="sb-ad-sub">Admin menentukan sandi awal (minimal 12 karakter).</p></div>
      <div className="sb-field"><label htmlFor="a-role">Peran *</label><select id="a-role" className="sb-input" value={acc.role} onChange={(e) => setAcc({ ...acc, role: e.target.value as Role })}><option value="GURU">Guru</option><option value="SISWA">Siswa</option><option value="SUPER_ADMIN">Admin</option></select></div>
      <div className="sb-field"><label htmlFor="a-name">Nama lengkap *</label><input id="a-name" className="sb-input" value={acc.name} onChange={(e) => setAcc({ ...acc, name: e.target.value })} minLength={2} maxLength={120} required /></div>
      <div className="sb-field"><label htmlFor="a-id">NIS / ID login *</label><input id="a-id" className="sb-input" value={acc.identifier} onChange={(e) => setAcc({ ...acc, identifier: e.target.value })} minLength={3} maxLength={80} required /></div>
      <div className="sb-field"><label htmlFor="a-mail">Email (opsional)</label><input id="a-mail" type="email" className="sb-input" value={acc.email} onChange={(e) => setAcc({ ...acc, email: e.target.value })} maxLength={254} placeholder="Otomatis dibuat jika kosong" /></div>
      <div className="sb-field"><label htmlFor="a-pw">Sandi *</label><input id="a-pw" type="password" className="sb-input" value={acc.password} onChange={(e) => setAcc({ ...acc, password: e.target.value })} minLength={12} maxLength={200} placeholder="Minimal 12 karakter" autoComplete="new-password" required /></div>
      {acc.role === "SISWA" && <div className="sb-field"><label htmlFor="a-class">Kelas siswa *</label><select id="a-class" className="sb-input" value={acc.classId} onChange={(e) => setAcc({ ...acc, classId: e.target.value })} required><option value="">Pilih kelas</option>{classes.map((c) => <option key={c._id} value={c._id}>{c.name} · {c.subject}</option>)}</select></div>}
      <button type="submit" className="sb-btn" disabled={busy === "acc"}>{busy === "acc" ? "Membuat akun…" : "Buat akun"}</button>
    </form>
  );
  const classForm = (
    <form className="sb-panel sb-ad-card" onSubmit={(e) => { e.preventDefault(); void run("cls", async () => {
      await api("/api/admin/users", post({ resource: "class", name: cls.name, subject: cls.subject, academicTerm: cls.term, teacherId: cls.teacherId }));
      setCls({ ...cls, name: "", subject: "" });
    }, "Kelas berhasil dibuat."); }}>
      <div><h2>Tambah kelas baru</h2><p className="sb-ad-sub">Kelas langsung tersimpan dan muncul di akun guru pengampu.</p></div>
      <div className="sb-field"><label htmlFor="c-name">Nama kelas *</label><input id="c-name" className="sb-input" placeholder="Contoh: XI RPL B" value={cls.name} onChange={(e) => setCls({ ...cls, name: e.target.value })} minLength={2} maxLength={80} required /></div>
      <div className="sb-field"><label htmlFor="c-sub">Mata pelajaran *</label><input id="c-sub" className="sb-input" placeholder="Contoh: Pemrograman Web" value={cls.subject} onChange={(e) => setCls({ ...cls, subject: e.target.value })} minLength={2} maxLength={80} required /></div>
      <div className="sb-field"><label htmlFor="c-term">Tahun ajaran *</label><input id="c-term" className="sb-input" value={cls.term} onChange={(e) => setCls({ ...cls, term: e.target.value })} minLength={3} maxLength={40} required /></div>
      <div className="sb-field"><label htmlFor="c-teacher">Guru pengampu *</label><select id="c-teacher" className="sb-input" value={cls.teacherId} onChange={(e) => setCls({ ...cls, teacherId: e.target.value })} required><option value="">Pilih guru</option>{teachers.map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}</select>{teachers.length === 0 && <small className="sb-ad-sub">Belum ada akun guru. Buat akun guru lebih dulu.</small>}</div>
      <button type="submit" className="sb-btn" disabled={busy === "cls" || teachers.length === 0}>{busy === "cls" ? "Menyimpan…" : "Buat kelas"}</button>
    </form>
  );
  const materialForm = (
    <form className="sb-panel sb-ad-card" onSubmit={(e) => { e.preventDefault(); void run("mat", async () => {
      await api("/api/admin/users", post({ resource: "material", classId: mat.classId, title: mat.title, description: mat.description, youtubeUrl: mat.youtube || undefined }));
      setMat({ ...mat, title: "", description: "", youtube: "" });
    }, "Materi berhasil ditambahkan."); }}>
      <div><h2>Tambah materi</h2><p className="sb-ad-sub">Materi terbit langsung di kelas yang dipilih.</p></div>
      <div className="sb-field"><label htmlFor="m-class">Kelas *</label><select id="m-class" className="sb-input" value={mat.classId} onChange={(e) => setMat({ ...mat, classId: e.target.value })} required><option value="">Pilih kelas</option>{classes.map((c) => <option key={c._id} value={c._id}>{c.name} · {c.subject}</option>)}</select></div>
      <div className="sb-field"><label htmlFor="m-title">Judul materi *</label><input id="m-title" className="sb-input" value={mat.title} onChange={(e) => setMat({ ...mat, title: e.target.value })} minLength={2} maxLength={160} required /></div>
      <div className="sb-field"><label htmlFor="m-desc">Isi / deskripsi</label><textarea id="m-desc" className="sb-input sb-ad-textarea" rows={6} value={mat.description} onChange={(e) => setMat({ ...mat, description: e.target.value })} maxLength={5000} /></div>
      <div className="sb-field"><label htmlFor="m-yt">Tautan YouTube (opsional)</label><input id="m-yt" type="url" className="sb-input" placeholder="https://www.youtube.com/watch?v=…" value={mat.youtube} onChange={(e) => setMat({ ...mat, youtube: e.target.value })} /></div>
      <button type="submit" className="sb-btn" disabled={busy === "mat" || classes.length === 0}>{busy === "mat" ? "Menyimpan…" : "Tambah materi"}</button>
    </form>
  );
  const listCard = (title: string, sub: string, body: React.ReactNode, extra?: React.ReactNode) => (
    <section className="sb-panel sb-ad-card" aria-label={title}>
      <div className="sb-ad-head"><div><h2>{title}</h2><p className="sb-ad-sub">{sub}</p></div>{extra}</div>
      {body}
    </section>
  );
  const roleSelect = (
    <select className="sb-input sb-ad-filter" aria-label="Filter peran" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as typeof roleFilter)}>
      <option value="ALL">Semua peran</option><option value="GURU">Guru</option><option value="SISWA">Siswa</option><option value="SUPER_ADMIN">Admin</option>
    </select>
  );

  return (
    <div className="sb-page sb-ad">
      <header className="sb-header">
        <div className="sb-brand"><span className="sb-brand-mark"><SbIcon name="book" /></span><span className="sb-brand-name">SINBAR</span></div>
        <div className="sb-header-title"><strong>Panel Admin</strong><span>Super Admin</span></div>
        <div className="sb-spacer" />
        <button type="button" className="sb-icon-btn" onClick={toggleTheme} aria-label={theme === "dark" ? "Ganti ke tema terang" : "Ganti ke tema gelap"}><SbIcon name={theme === "dark" ? "sun" : "moon"} /></button>
        <span className="sb-user" aria-label={`Masuk sebagai ${adminName}`}><span className="sb-avatar">{initials}</span><span className="sb-ad-username">{adminName}</span></span>
        <button type="button" className="sb-btn sb-btn-ghost sb-btn-sm" onClick={logout}>Keluar</button>
      </header>

      <div className={`sb-ad-shell${collapsed ? " is-collapsed" : ""}`}>
        <aside className="sb-ad-side">
          <nav aria-label="Menu admin" className="sb-ad-nav">
            <span className="sb-ad-nav-h">MENU ADMIN</span>
            {NAV.map((item) => (
              <button key={item.id} type="button" className="sb-ad-nav-item" aria-current={view === item.id ? "page" : undefined} title={item.label} onClick={() => setView(item.id)}>
                <SbIcon name={item.icon} /><span className="sb-ad-nav-label">{item.label}</span><span className="sb-ad-nav-short">{item.short}</span>
              </button>
            ))}
            <button type="button" className="sb-ad-collapse" aria-expanded={!collapsed} aria-label={collapsed ? "Buka menu" : "Ciutkan menu"} onClick={toggleNav}>{collapsed ? "»" : "« Ciutkan"}</button>
          </nav>
        </aside>

        <main className="sb-ad-main">
          <div className="sb-ad-title">
            <div><h1>{view === "ringkasan" ? "Pusat kendali kelas dan pengguna" : current.label}</h1><p>Kelola akun, kelas, dan materi SINBAR.</p></div>
          </div>
          <div className="sb-ad-search" role="search">
            <SbIcon name="search" />
            <input type="search" className="sb-ad-search-input" aria-label="Cari di panel admin" placeholder={current.search} value={query} onChange={(e) => setQuery(e.target.value)} />
            {query && <button type="button" className="sb-icon-btn" aria-label="Hapus pencarian" onClick={() => setQuery("")}><SbIcon name="close" /></button>}
          </div>

          {view === "ringkasan" && (
            <>
              <section className="sb-ad-stats" aria-label="Ringkasan sistem">
                {stats.map((s) => <div key={s.label} className="sb-ad-stat"><span className="sb-ad-stat-ico"><SbIcon name={s.icon} /></span><div><span>{s.label}</span><strong>{s.value}</strong></div></div>)}
              </section>
              <div className="sb-ad-actions">
                <button type="button" className="sb-btn" onClick={() => setView("akun")}>+ Tambah pengguna</button>
                <button type="button" className="sb-btn sb-btn-ghost" onClick={() => setView("kelas")}>+ Tambah kelas</button>
                <button type="button" className="sb-btn sb-btn-ghost" onClick={() => setView("materi")}>+ Tambah materi</button>
              </div>
              {listCard("Akun terbaru", "Delapan akun terakhir.", userTable(8), roleSelect)}
              {listCard("Kelas terdaftar", "Kelas aktif di sistem.", classTable)}
            </>
          )}
          {view === "akun" && <div className="sb-ad-grid">{accountForm}{listCard("Daftar akun", `${fUsers.length} akun`, userTable(), roleSelect)}</div>}
          {view === "kelas" && <div className="sb-ad-grid">{classForm}{listCard("Daftar kelas", `${fClasses.length} kelas`, classTable)}</div>}
          {view === "materi" && <div className="sb-ad-grid">{materialForm}{listCard("Daftar materi", `${fMaterials.length} materi`, materialTable)}</div>}
        </main>
      </div>

      <div className={`sb-toast${toast.show ? " show" : ""}`} role="status" aria-live="polite">{toast.msg}</div>
    </div>
  );
}
