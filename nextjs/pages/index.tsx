import { useEffect } from "react";
import Head from "next/head";
import { guruShellHtml } from "../lib/guruShell";

export default function GuruPage() {
  useEffect(() => {
    const script = document.createElement("script");
    script.src = "/guru-app.js";
    script.async = false;
    script.setAttribute("data-sifora", "guru");
    document.body.appendChild(script);

    return () => {
      script.remove();
      // stop any pending toast timer from the previous mount
      const w = window as unknown as { _toastTimer?: number };
      if (w._toastTimer) clearTimeout(w._toastTimer);
    };
  }, []);

  return (
    <>
      <Head>
        <title>SINBAR — Dashboard Guru</title>
        <meta name="description" content="Workspace guru SINBAR: kelola kelas, materi, siswa, tugas, dan input nilai cepat." />
      </Head>
      <div dangerouslySetInnerHTML={{ __html: guruShellHtml }} />
    </>
  );
}
