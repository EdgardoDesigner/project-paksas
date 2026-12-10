import { useEffect } from "react";
import Head from "next/head";
import { siswaShellHtml } from "../lib/siswaShell";

export default function SiswaPage() {
  useEffect(() => {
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
  }, []);

  return (
    <>
      <Head>
        <title>SINBAR — Ruang Belajar Siswa</title>
        <meta name="description" content="Ruang belajar siswa SINBAR: materi, tugas, dan nilai dalam satu tempat." />
      </Head>
      <div dangerouslySetInnerHTML={{ __html: siswaShellHtml }} />
    </>
  );
}
