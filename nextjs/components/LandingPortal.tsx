import React, { useState } from "react";
import { useRouter } from "next/router";
import Topbar from "./Topbar";
import { saveSession, useTheme } from "../lib/lmsTypes";
import { authenticateDemoAccount } from "../lib/demoAccounts";

export default function LandingPortal() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    const account = authenticateDemoAccount(email, password);
    if (!account) {
      setError("Email atau kata sandi tidak cocok dengan akun demo.");
      return;
    }

    setError("");
    saveSession({
      name: name.trim() || account.name,
      email: account.email,
      role: account.role,
    });
    if (account.role === "guru") router.push("/guru");
    else if (account.role === "admin") router.push("/admin");
    else router.push("/siswa");
  }

  return (
    <div className="sifora-app">
      <Topbar
        theme={theme}
        onToggleTheme={toggleTheme}
        roleLabel="Ruang Belajar Digital"
        showHomeLink={false}
      />

      <div
        className="container"
        style={{
          minHeight: "calc(100vh - 110px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px 16px",
        }}
      >
        <form
          className="login-card"
          style={{ width: "100%", maxWidth: 420 }}
          onSubmit={handleLogin}
        >
          <div style={{ textAlign: "center", marginBottom: 20 }}>
            <div
              className="brand-badge"
              style={{ width: 48, height: 48, borderRadius: 14, margin: "0 auto 12px" }}
            >
              <span className="ms ms-fill ms-lg">school</span>
            </div>
            <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 4 }}>Masuk ke SinBar</h1>
            <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
              Gunakan akun sekolah Anda untuk melanjutkan ke kelas
            </p>
          </div>

          <div className="field">
            <label>Nama Lengkap</label>
            <input
              type="text"
              placeholder="Contoh: Alya Putri"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label>Email</label>
            <input
              type="text"
              placeholder="nama@sinbar.sch.id"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError("");
              }}
              required
            />
          </div>

          <div className="field">
            <label>Kata Sandi</label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError("");
              }}
              required
              style={{
                fontFamily: "inherit",
                fontSize: 13,
                color: "var(--text-main)",
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-sm)",
                padding: "9px 11px",
                width: "100%",
              }}
            />
          </div>

          {error && (
            <div
              role="alert"
              style={{
                marginBottom: 10,
                padding: "9px 11px",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--danger-300, #fca5a5)",
                background: "var(--danger-50, #fef2f2)",
                color: "var(--danger-700, #b91c1c)",
                fontSize: 12.5,
                fontWeight: 600,
              }}
            >
              {error}
            </div>
          )}

          <button type="submit" className="btn btn-primary" style={{ width: "100%", padding: "11px 14px", marginTop: 4 }}>
            <span className="ms ms-sm">login</span>
            <span>Masuk</span>
          </button>
        </form>
      </div>
    </div>
  );
}
