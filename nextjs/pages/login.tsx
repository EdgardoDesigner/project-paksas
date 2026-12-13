import { FormEvent, useState } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import { saveSession, type RoleMode, useTheme } from "../lib/lmsTypes";

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { theme, toggleTheme } = useTheme();

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Login gagal");
      saveSession({
        name: result.user.name,
        email: result.user.email,
        role: result.user.role as RoleMode,
      });
      const next = typeof router.query.next === "string" ? router.query.next : "/siswa";
      await router.replace(next);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Login gagal");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Head><title>SINBAR — Login</title></Head>
      <main className="relative grid min-h-screen place-items-center overflow-hidden bg-slate-950 p-6 font-sans">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(37,99,235,.45),transparent_35%),radial-gradient(circle_at_85%_80%,rgba(124,58,237,.4),transparent_35%)]" />
        <button type="button" onClick={toggleTheme} className="absolute right-5 top-5 z-10 grid h-10 w-10 place-items-center rounded-xl border border-white/15 bg-white/10 text-white backdrop-blur transition hover:bg-white/20" aria-label="Ganti tema"><span className="material-symbols-rounded">{theme === "dark" ? "light_mode" : "dark_mode"}</span></button>
        <section className="relative z-10 w-full max-w-md rounded-3xl border border-white/15 bg-white/95 p-8 shadow-2xl shadow-black/30 backdrop-blur dark:bg-slate-900/95 sm:p-10">
          <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-600/30"><span className="material-symbols-rounded">school</span></span><span className="font-extrabold tracking-wide text-slate-900 dark:text-white">SINBAR</span></div>
          <h1 className="mt-7 text-2xl font-extrabold text-slate-900">Masuk ke ruang belajar</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">Gunakan email atau NIS/NIP untuk melanjutkan.</p>
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <label className="grid gap-1.5 text-sm font-bold text-slate-700">Email atau NIS/NIP<input className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100" value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" required /></label>
            <label className="grid gap-1.5 text-sm font-bold text-slate-700 dark:text-slate-200">Kata sandi<div className="relative"><input className="w-full rounded-lg border border-slate-300 px-3 py-2.5 pr-12 font-normal outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800" type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required /><button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute inset-y-0 right-0 grid w-11 place-items-center text-slate-400" aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}><span className="material-symbols-rounded text-lg">{showPassword ? "visibility_off" : "visibility"}</span></button></div></label>
            {error && <div className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700" role="alert">{error}</div>}
            <button className="mt-2 w-full rounded-lg bg-blue-600 px-4 py-3 font-extrabold text-white transition hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60" type="submit" disabled={loading}>{loading ? "Memeriksa..." : "Masuk"}</button>
          </form>
          <div className="mt-6 rounded-xl border border-blue-100 bg-blue-50 px-3 py-2.5 text-center text-xs text-blue-800 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">Akun demo siswa: <code className="font-bold">24250001</code> / <code className="font-bold">demo</code></div>
        </section>
      </main>
    </>
  );
}
