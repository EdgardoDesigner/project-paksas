import { useEffect, useState } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import { saveSession } from "../lib/lmsTypes";
import { siswaShellHtml } from "../lib/siswaShell";
import { getRequestUser, homeForRole, loginLocation, type ServerUser } from "../lib/serverAuth";

export default function GradesPage({ authUser }: { authUser: ServerUser }) {
  const router = useRouter();
  const [authReady, setAuthReady] = useState(false);
  useEffect(() => {
    saveSession({ name: authUser.name, email: authUser.email, role: authUser.role });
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
  }, [router, authUser]);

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

export async function getServerSideProps(context: { req: import("http").IncomingMessage; resolvedUrl: string }) {
  const user = await getRequestUser(context.req);
  if (!user) return { redirect: { destination: loginLocation(context.resolvedUrl), permanent: false } };
  if (user.role !== "siswa") return { redirect: { destination: homeForRole(user.role), permanent: false } };
  return { props: { authUser: user } };
}
