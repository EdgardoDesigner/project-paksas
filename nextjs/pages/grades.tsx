import { useEffect, useState } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import { getSession } from "../lib/lmsTypes";
import { siswaShellHtml } from "../lib/siswaShell";

export default function GradesPage() {
  const router = useRouter();
  const [authReady, setAuthReady] = useState(false);
  useEffect(() => {
    const session = getSession();
    if (!session || session.role !== "siswa") {
      router.replace(`/login?next=${encodeURIComponent("/grades")}`);
      return;
    }
    setAuthReady(true);
    // Sama seperti halaman siswa; siswa-app.js mendeteksi path /grades
    // dan langsung membuka tab Nilai.
    const script = document.createElement("script");
    script.src = "/siswa-app.js";
    script.async = false;
    script.setAttribute("data-sifora", "siswa");
    document.body.appendChild(script);

    return () => {
      script.remove();
      const w = window as unknown as { _toastTimer?: number };
      if (w._toastTimer) clearTimeout(w._toastTimer);
    };
  }, [router]);

  if (!authReady) return null;

  return (
    <>
      <Head>
        <title>SINBAR — Nilai &amp; Progres</title>
        <meta name="description" content="Lihat rekap nilai, progres materi, dan catatan belajar siswa." />
      </Head>
      <div dangerouslySetInnerHTML={{ __html: siswaShellHtml }} />
    </>
  );
}
