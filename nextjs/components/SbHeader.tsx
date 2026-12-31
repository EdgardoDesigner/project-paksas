import React from "react";
import Link from "next/link";
import SbIcon from "./SbIcon";
import { useTheme } from "../lib/lmsTypes";

interface SbHeaderProps {
  /** Tautan kembali. Jika diisi, tombol panah ditampilkan sebagai ganti logo. */
  backHref?: string;
  backLabel?: string;
  onBack?: () => void;
  title?: string;
  subtitle?: string;
  userName?: string;
  /** Persentase 0–100 untuk bar progres tipis di bawah header (mode baca). */
  progress?: number;
  children?: React.ReactNode;
}

function initials(name?: string) {
  if (!name) return "S";
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("") || "S";
}

export default function SbHeader({
  backHref,
  backLabel = "Kembali",
  onBack,
  title,
  subtitle,
  userName,
  progress,
  children,
}: SbHeaderProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sb-header">
      {backHref ? (
        onBack ? (
        <button type="button" className="sb-icon-btn" aria-label={backLabel} onClick={onBack}>
          <SbIcon name="back" />
        </button>
        ) : <Link href={backHref} className="sb-icon-btn" aria-label={backLabel}>
          <SbIcon name="back" />
        </Link>
      ) : (
        <Link href="/siswa" className="sb-brand" aria-label="SINBAR — beranda">
          <span className="sb-brand-mark">
            <SbIcon name="book" />
          </span>
          <span className="sb-brand-name">SINBAR</span>
        </Link>
      )}
      {title && (
        <div className="sb-header-title">
          <strong>{title}</strong>
          {subtitle && <span>{subtitle}</span>}
        </div>
      )}
      <div className="sb-spacer" />
      {children}
      <button
        type="button"
        className="sb-icon-btn"
        onClick={toggleTheme}
        aria-label={theme === "dark" ? "Ganti ke tema terang" : "Ganti ke tema gelap"}
      >
        <SbIcon name={theme === "dark" ? "sun" : "moon"} />
      </button>
      <Link href="/profil" className="sb-user" aria-label="Profil saya">
        <span className="sb-avatar">{initials(userName)}</span>
        <span>{userName || "Siswa"}</span>
      </Link>
      {typeof progress === "number" && (
        <div
          className="sb-header-progress"
          role="progressbar"
          aria-label="Progres membaca"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
        >
          <span style={{ width: `${Math.max(0, Math.min(100, progress))}%` }} />
        </div>
      )}
    </header>
  );
}
