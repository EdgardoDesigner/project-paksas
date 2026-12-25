import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { AuthSession, ThemeMode, clearSession, getSession } from "../lib/lmsTypes";

interface TopbarProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  roleLabel?: string;
  showHomeLink?: boolean;
}

export default function Topbar({
  theme,
  onToggleTheme,
  roleLabel,
  showHomeLink = true,
}: TopbarProps) {
  const router = useRouter();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    setSession(getSession());
  }, []);

  const displayName = session?.name || "Alya Putri";
  const displayRole =
    session?.role === "guru"
      ? "Guru"
      : session?.role === "admin"
        ? "Super Admin"
        : session?.role === "siswa"
          ? "Siswa"
          : roleLabel || "Pengguna";

  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    clearSession();
    router.push("/login");
  }

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link href="/" className="brand">
          <div className="brand-badge">
            <span className="ms ms-fill ms-sm">menu_book</span>
          </div>
          <div className="brand-copy">
            <div className="brand-title">SinBar</div>
            <div className="brand-sub">{roleLabel || "Artikel Materi • Tugas • Nilai"}</div>
          </div>
        </Link>

        <div className="topbar-controls">
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            title={theme === "light" ? "Aktifkan Mode Gelap" : "Aktifkan Mode Terang"}
            aria-label="Ganti Tema"
          >
            <span className="ms ms-sm">{theme === "light" ? "dark_mode" : "light_mode"}</span>
          </button>

          {showHomeLink && (
            <>
              <div className="profile-menu-wrap">
              <button type="button" className="profile-pill" title="Buka menu profil" aria-expanded={profileOpen} onClick={() => setProfileOpen((value) => !value)}>
                <span className="profile-avatar">{initials || "U"}</span>
                <span className="profile-meta">
                  <span className="profile-name">{displayName}</span>
                  <span className="profile-role">{displayRole}</span>
                </span>
              </button>
              {profileOpen && <div className="profile-menu" role="menu">
                <Link href="/profil" role="menuitem" onClick={() => setProfileOpen(false)}>Profil saya</Link>
                <button type="button" role="menuitem" onClick={handleLogout}>Keluar</button>
              </div>}
              </div>

              <button
                type="button"
                className="btn btn-ghost btn-sm logout-btn"
                onClick={handleLogout}
                title="Keluar"
              >
                <span className="ms ms-sm">logout</span>
                <span className="logout-label">Keluar</span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
