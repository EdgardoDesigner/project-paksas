import { FormEvent, useEffect, useMemo, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { clearSession, getSession, saveSession, useTheme } from "../lib/lmsTypes";
import SbIcon from "../components/SbIcon";
import { getRequestUser, homeForRole, loginLocation, type ServerUser } from "../lib/serverAuth";

interface UserProfile {
  name: string;
  role: string;
  identifier: string;
  email: string;
  bio: string;
}

const PROFILE_KEY = "sifora_user_profile_v1";

export default function ProfilPage({ authUser }: { authUser: ServerUser }) {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const session = getSession() || authUser;
  const profileKey = `${PROFILE_KEY}:${session?.role || "user"}:${session?.email || session?.name || "local"}`;
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile>({
    name: session?.name || "",
    role: session?.role === "guru" ? "Guru" : session?.role === "admin" ? "Admin" : "Siswa",
    identifier: "",
    email: session?.email || "",
    bio: "",
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const activeSession = authUser;
    saveSession({ name: activeSession.name, email: activeSession.email, role: activeSession.role });
    setProfile((current) => ({
      ...current,
      name: activeSession.name,
      email: activeSession.email || current.email,
      role: activeSession.role === "guru" ? "Guru" : activeSession.role === "admin" ? "Admin" : "Siswa",
    }));
    try {
      const stored = localStorage.getItem(profileKey);
      if (stored) setProfile((current) => ({ ...current, ...JSON.parse(stored), role: current.role }));
    } catch {
      // Ignore malformed local profile data.
    }
    setAuthReady(true);
  }, [profileKey, router, authUser]);

  const initials = useMemo(
    () => profile.name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "S",
    [profile.name],
  );
  const homeHref = homeForRole(session.role);

  function handleSave(event: FormEvent) {
    event.preventDefault();
    localStorage.setItem(profileKey, JSON.stringify(profile));
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2200);
  }

  async function handleLogout() {
    try { await fetch("/api/auth/logout", { method: "POST" }); } catch { /* Continue local logout. */ }
    clearSession();
    await router.replace("/login");
  }

  if (!authReady) return null;

  return (
    <>
      <Head><title>SINBAR — Profil</title><meta name="description" content="Kelola informasi profil akun SINBAR." /></Head>
      <main className="min-h-screen bg-[#f5f7fb] font-sans text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
          <div className="mx-auto flex min-h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
            <Link href={homeHref} aria-label="Kembali" className="grid h-10 w-10 place-items-center rounded-full text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"><SbIcon name="back" /></Link>
            <div className="min-w-0"><p className="text-xs text-slate-500 dark:text-slate-400">SINBAR · Akun</p><h1 className="text-sm font-extrabold">Profil saya</h1></div>
            <div className="ml-auto flex items-center gap-2">
              <button type="button" onClick={toggleTheme} className="grid h-10 w-10 place-items-center rounded-full text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800" aria-label={theme === "dark" ? "Ganti ke tema terang" : "Ganti ke tema gelap"}><SbIcon name={theme === "dark" ? "sun" : "moon"} /></button>
              <button type="button" onClick={handleLogout} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">Keluar</button>
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-9">
          <div className="mb-6"><h2 className="text-2xl font-extrabold tracking-tight sm:text-[28px]">Pengaturan profil</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Perbarui informasi yang ditampilkan di ruang belajar.</p></div>
          <div className="grid items-start gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
            <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
              <div className="flex items-center gap-4 lg:flex-col lg:items-start">
                <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-[#e4ecfd] text-xl font-extrabold text-[#1d3fa8] dark:bg-blue-950 dark:text-blue-200">{initials}</span>
                <div className="min-w-0"><span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{profile.role}</span><h3 className="mt-2 truncate text-lg font-extrabold">{profile.name}</h3><p className="mt-1 break-all text-sm text-slate-500 dark:text-slate-400">{profile.email || "Email belum ditambahkan"}</p></div>
              </div>
              <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800"><p className="text-xs font-bold uppercase tracking-wider text-slate-400">NIS / NIP</p><p className="mt-1 text-sm font-semibold">{profile.identifier || "Belum diisi"}</p></div>
              {profile.bio && <p className="mt-4 text-sm leading-6 text-slate-500 dark:text-slate-400">{profile.bio}</p>}
            </aside>

            <form onSubmit={handleSave} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-7">
              <div className="mb-6 border-b border-slate-100 pb-4 dark:border-slate-800"><h3 className="text-base font-extrabold">Informasi akun</h3><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Informasi ini disimpan di perangkat ini.</p></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm font-bold">Nama lengkap<input className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800" value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} required /></label>
                <label className="grid gap-1.5 text-sm font-bold">Peran<input className="h-11 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-normal text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400" value={profile.role} readOnly /></label>
                <label className="grid gap-1.5 text-sm font-bold">NIS / NIP<input className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800" value={profile.identifier} onChange={(event) => setProfile({ ...profile, identifier: event.target.value })} /></label>
                <label className="grid gap-1.5 text-sm font-bold">Email<input type="email" className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800" value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} /></label>
              </div>
              <label className="mt-4 grid gap-1.5 text-sm font-bold">Bio singkat<textarea rows={3} maxLength={240} placeholder="Ceritakan sedikit tentang diri Anda" className="resize-y rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal leading-6 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800" value={profile.bio} onChange={(event) => setProfile({ ...profile, bio: event.target.value })} /></label>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800"><p className={`text-sm font-semibold text-emerald-600 transition-opacity ${saved ? "opacity-100" : "opacity-0"}`} role="status">Profil tersimpan.</p><button type="submit" className="min-h-11 rounded-lg bg-[#2456e0] px-5 text-sm font-extrabold text-white transition hover:bg-blue-700">Simpan perubahan</button></div>
            </form>
          </div>
        </div>
      </main>
    </>
  );
}

export async function getServerSideProps(context: { req: import("http").IncomingMessage; resolvedUrl: string }) {
  const user = await getRequestUser(context.req);
  if (!user) return { redirect: { destination: loginLocation(context.resolvedUrl), permanent: false } };
  return { props: { authUser: user } };
}
