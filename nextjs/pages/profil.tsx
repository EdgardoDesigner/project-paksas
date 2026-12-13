import { FormEvent, useEffect, useMemo, useState } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import { clearSession, getSession, useTheme } from "../lib/lmsTypes";

interface UserProfile {
  name: string;
  role: string;
  identifier: string;
  email: string;
  bio: string;
}

const PROFILE_KEY = "sifora_user_profile_v1";

export default function ProfilPage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const session = getSession();
  const [profile, setProfile] = useState<UserProfile>({
    name: session?.name || "Siswa SINBAR",
    role: session?.role === "siswa" ? "Siswa" : "Pengguna",
    identifier: "",
    email: session?.email || "",
    bio: "Pelajar yang sedang membangun kebiasaan belajar terarah.",
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(PROFILE_KEY);
      if (stored) setProfile((current) => ({ ...current, ...JSON.parse(stored) }));
    } catch {
      // Ignore malformed local profile data.
    }
  }, []);

  const initials = useMemo(
    () => profile.name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "S",
    [profile.name],
  );

  function handleSave(event: FormEvent) {
    event.preventDefault();
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2200);
  }

  function handleLogout() {
    clearSession();
    router.replace("/login");
  }

  return (
    <>
      <Head><title>SINBAR — Profil Siswa</title></Head>
      <main className="min-h-screen bg-slate-50 font-sans text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <header className="border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
            <button type="button" onClick={() => router.back()} className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-blue-600 dark:text-slate-300"><span className="text-lg">←</span> Kembali</button>
            <div className="flex items-center gap-2">
              <button type="button" onClick={toggleTheme} className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800" aria-label="Ganti tema"><span className="material-symbols-rounded text-lg">{theme === "dark" ? "light_mode" : "dark_mode"}</span></button>
              <button type="button" onClick={handleLogout} className="rounded-lg px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30">Keluar</button>
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
          <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-blue-700 via-indigo-700 to-violet-700 p-6 text-white shadow-xl shadow-blue-900/15 sm:p-8">
            <div className="flex flex-wrap items-center gap-5">
              <div className="grid h-20 w-20 shrink-0 place-items-center rounded-3xl bg-white/15 text-2xl font-extrabold ring-2 ring-white/30">{initials}</div>
              <div className="min-w-0"><p className="text-xs font-bold uppercase tracking-[.18em] text-blue-100">Profil Saya</p><h1 className="mt-1 truncate text-2xl font-extrabold sm:text-3xl">{profile.name}</h1><p className="mt-1 truncate text-sm text-blue-100">{profile.email || "Tambahkan email Anda"}</p></div>
            </div>
          </section>

          <form onSubmit={handleSave} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-7">
            <div className="mb-6"><h2 className="text-lg font-extrabold">Informasi profil</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Data ini membantu guru mengenali akun Anda.</p></div>
            <div className="grid gap-5 md:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-bold">Nama lengkap<input className="rounded-xl border border-slate-300 bg-white px-3.5 py-3 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} required /></label>
              <label className="grid gap-1.5 text-sm font-bold">Peran<input className="rounded-xl border border-slate-300 bg-slate-100 px-3.5 py-3 font-normal text-slate-500 dark:border-slate-700 dark:bg-slate-800" value={profile.role} readOnly /></label>
              <label className="grid gap-1.5 text-sm font-bold">NIS / NIP<input className="rounded-xl border border-slate-300 bg-white px-3.5 py-3 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800" value={profile.identifier} onChange={(e) => setProfile({ ...profile, identifier: e.target.value })} /></label>
              <label className="grid gap-1.5 text-sm font-bold">Email<input type="email" className="rounded-xl border border-slate-300 bg-white px-3.5 py-3 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} /></label>
            </div>
            <label className="mt-5 grid gap-1.5 text-sm font-bold">Bio singkat<textarea rows={4} className="resize-y rounded-xl border border-slate-300 bg-white px-3.5 py-3 font-normal leading-6 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800" value={profile.bio} onChange={(e) => setProfile({ ...profile, bio: e.target.value })} /></label>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3"><p className={`text-sm font-semibold text-emerald-600 transition-opacity ${saved ? "opacity-100" : "opacity-0"}`}>Profil tersimpan.</p><button type="submit" className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-blue-700">Simpan perubahan</button></div>
          </form>
        </div>
      </main>
    </>
  );
}
