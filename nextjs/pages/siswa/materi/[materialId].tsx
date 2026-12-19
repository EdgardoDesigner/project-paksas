import { useEffect, useMemo, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import StudentMaterialView from "../../../components/StudentMaterialView";
import SbHeader from "../../../components/SbHeader";
import { getSession, saveSession, useLmsStore } from "../../../lib/lmsTypes";
import { buildLearningPath } from "../../../lib/learning";
import { getRequestUser, homeForRole, loginLocation, type ServerUser } from "../../../lib/serverAuth";

export default function StudentMaterialPage({ authUser }: { authUser: ServerUser }) {
  const router = useRouter();
  const materialId = typeof router.query.materialId === "string" ? router.query.materialId : null;
  const kelasParam = typeof router.query.kelas === "string" ? router.query.kelas : "";
  const [authReady, setAuthReady] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const { db, setDb, showToast } = useLmsStore();

  useEffect(() => {
    saveSession({ name: authUser.name, email: authUser.email, role: authUser.role });
    setAuthReady(true);
  }, [router, authUser]);

  // Bar progres baca di bawah header mengikuti posisi gulir halaman.
  useEffect(() => {
    function update() {
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - window.innerHeight;
      setScrollProgress(scrollable > 0 ? (window.scrollY / scrollable) * 100 : 100);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [materialId]);

  const cls = db.classes.find((item) => item.id === (kelasParam || db.activeClassId)) || db.classes[0];
  const path = useMemo(() => (cls ? buildLearningPath(cls, db) : []), [cls, db]);
  const items = path.flatMap((chapter) => [
    chapter.chapter.id,
    ...chapter.subChapters.map((item) => item.subChapter.id),
  ]);

  if (!authReady || !router.isReady || !materialId) return null;

  const session = getSession() || authUser;
  const classHref = cls ? `/siswa?kelas=${encodeURIComponent(cls.id)}` : "/siswa";

  if (!cls || !items.includes(materialId)) {
    return (
      <div className="sb-page">
        <SbHeader backHref={classHref} backLabel="Kembali ke kelas" userName={session?.name} />
        <main className="sb-locked">
          <h1>Materi tidak ditemukan</h1>
          <p>Materi ini mungkin sudah dihapus oleh guru.</p>
          <Link href={classHref} className="sb-btn">Kembali ke kelas</Link>
        </main>
      </div>
    );
  }

  const goTo = (id: string) => {
    void router.push(`/siswa/materi/${encodeURIComponent(id)}?kelas=${encodeURIComponent(cls.id)}`);
  };

  return (
    <div className="sb-page">
      <Head>
        <title>{`${cls.subject} — SINBAR`}</title>
        <meta name="description" content="Baca materi pembelajaran SINBAR." />
      </Head>
      <SbHeader
        backHref={classHref}
        backLabel="Kembali ke kelas"
        title={cls.subject}
        subtitle={cls.name}
        userName={session?.name}
        progress={scrollProgress}
      />
      <StudentMaterialView
        path={path}
        selectedId={materialId}
        articleOnly
        teacherName={cls.teacherName}
        onSelect={goTo}
        onComplete={(id) => {
          setDb((previous) => ({ ...previous, completedSubIds: { ...previous.completedSubIds, [id]: true } }));
          showToast("Materi ditandai selesai");
        }}
        onGoToAssignment={(id) =>
          router.push(`/siswa?kelas=${encodeURIComponent(cls.id)}&tab=tugas&assignment=${encodeURIComponent(id)}`)
        }
      />
    </div>
  );
}

export async function getServerSideProps(context: { req: import("http").IncomingMessage; resolvedUrl: string }) {
  const user = await getRequestUser(context.req);
  if (!user) return { redirect: { destination: loginLocation(context.resolvedUrl), permanent: false } };
  if (user.role !== "siswa") return { redirect: { destination: homeForRole(user.role), permanent: false } };
  return { props: { authUser: user } };
}
