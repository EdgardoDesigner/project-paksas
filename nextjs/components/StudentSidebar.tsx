import { useEffect, useState } from "react";
import Link from "next/link";
import SbIcon from "./SbIcon";

const items = [
  { id: "materi", label: "Materi", icon: "book" },
  { id: "tugas", label: "Tugas", icon: "task" },
  { id: "quiz", label: "Nilai & Kuis", icon: "chart" },
] as const;

type Section = (typeof items)[number]["id"];

export default function StudentSidebar({
  active,
  onNavigate,
}: {
  active: Section;
  onNavigate: (id: Section) => void;
}) {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem("sinbar_student_sidebar") === "collapsed");
    } catch {
      setCollapsed(false);
    }
  }, []);

  function toggleCollapsed() {
    setCollapsed((previous) => {
      const next = !previous;
      try {
        localStorage.setItem("sinbar_student_sidebar", next ? "collapsed" : "expanded");
      } catch {
        // Navigasi tetap berfungsi bila penyimpanan browser tidak tersedia.
      }
      return next;
    });
  }

  return (
    <div className={`sb-nav${collapsed ? " is-collapsed" : ""}`}>
      <nav className="sb-nav-rail" aria-label="Ruang belajar">
        <p className="sb-nav-heading">RUANG BELAJAR</p>
        <div className="sb-nav-items">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`sb-nav-item${active === item.id ? " is-active" : ""}`}
              aria-current={active === item.id ? "page" : undefined}
              aria-label={item.label}
              title={collapsed ? item.label : undefined}
              onClick={() => onNavigate(item.id)}
            >
              <SbIcon name={item.icon} />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
        <div className="sb-nav-spacer" />
        <Link className="sb-nav-item sb-nav-profile" href="/profil" aria-label="Profil" title={collapsed ? "Profil" : undefined}>
          <SbIcon name="user" />
          <span>Profil</span>
        </Link>
        <button
          type="button"
          className="sb-nav-collapse"
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Buka menu" : "Ciutkan menu"}
          title={collapsed ? "Buka menu" : "Ciutkan menu"}
          onClick={toggleCollapsed}
        >
          <SbIcon name="back" className={collapsed ? "is-open" : "is-closed"} />
          <span>{collapsed ? "Buka menu" : "Ciutkan menu"}</span>
        </button>
      </nav>

      <nav className="sb-nav-bottom" aria-label="Navigasi siswa">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`sb-nav-bottom-item${active === item.id ? " is-active" : ""}`}
            aria-current={active === item.id ? "page" : undefined}
            onClick={() => onNavigate(item.id)}
          >
            <SbIcon name={item.icon} />
            <span>{item.label}</span>
          </button>
        ))}
        <Link className="sb-nav-bottom-item" href="/profil" aria-label="Profil">
          <SbIcon name="user" />
          <span>Profil</span>
        </Link>
      </nav>
    </div>
  );
}
