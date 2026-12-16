import { useEffect, useState } from "react";

const items = [
  { id: "materi", label: "Materi", icon: "menu_book" },
  { id: "tugas", label: "Tugas", icon: "assignment" },
  { id: "quiz", label: "Nilai & Kuis", icon: "grade" },
] as const;

export default function StudentSidebar({
  active,
  onNavigate,
}: {
  active: "materi" | "tugas" | "quiz";
  onNavigate: (id: "materi" | "tugas" | "quiz") => void;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setCollapsed(localStorage.getItem("sinbar_student_sidebar") === "collapsed");
  }, []);

  function toggleCollapsed() {
    setCollapsed((previous) => {
      const next = !previous;
      localStorage.setItem("sinbar_student_sidebar", next ? "collapsed" : "expanded");
      return next;
    });
  }

  return (
    <div className={`student-sidebar-wrap${collapsed ? " is-collapsed" : ""}${mobileOpen ? " mobile-open" : ""}`}>
      <button type="button" className="student-mobile-menu" aria-expanded={mobileOpen} onClick={() => setMobileOpen((open) => !open)}>
        <span className="ms">{mobileOpen ? "close" : "menu"}</span>
        <span>{mobileOpen ? "Tutup navigasi" : "Navigasi kelas"}</span>
      </button>
      <nav className="student-sidebar" aria-label="Navigasi siswa">
        <div className="student-sidebar-heading">
          <p className="student-sidebar-label">RUANG BELAJAR</p>
          <button type="button" className="student-sidebar-collapse" title={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"} aria-label={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"} onClick={toggleCollapsed}>
            <span className="ms">{collapsed ? "left_panel_open" : "left_panel_close"}</span>
          </button>
        </div>
        {items.map((item) => (
          <button key={item.id} type="button" className={`student-sidebar-item${active === item.id ? " active" : ""}`} aria-current={active === item.id ? "page" : undefined} title={collapsed ? item.label : undefined} onClick={() => { onNavigate(item.id); setMobileOpen(false); }}>
            <span className="ms">{item.icon}</span><span className="student-sidebar-item-label">{item.label}</span>
          </button>
        ))}
        <a className="student-sidebar-item student-sidebar-profile" href="/profil" title={collapsed ? "Profil" : undefined}>
          <span className="ms">account_circle</span><span className="student-sidebar-item-label">Profil</span>
        </a>
      </nav>
    </div>
  );
}
