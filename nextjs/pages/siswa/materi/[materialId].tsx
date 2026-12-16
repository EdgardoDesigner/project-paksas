import { useEffect, useMemo, useState } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import StudentMaterialView from "../../../components/StudentMaterialView";
import { ACTIVE_STUDENT_ID, getSession, useLmsStore } from "../../../lib/lmsTypes";
import { buildLearningPath } from "../../../lib/learning";
import StudentSidebar from "../../../components/StudentSidebar";

export default function StudentMaterialPage() {
  const router = useRouter();
  const materialId = typeof router.query.materialId === "string" ? router.query.materialId : null;
  const [authReady, setAuthReady] = useState(false);
  const { db, setDb, showToast } = useLmsStore();

  useEffect(() => {
    const session = getSession();
    if (!session || session.role !== "siswa") {
      router.replace(`/login?next=${encodeURIComponent(router.asPath || "/siswa")}`);
      return;
    }
    setAuthReady(true);
  }, [router]);

  const cls = db.classes.find((item) => item.id === db.activeClassId) || db.classes[0];
  const path = useMemo(() => cls ? buildLearningPath(cls, db) : [], [cls, db]);
  const items = path.flatMap((chapter) => [
    chapter.chapter.id,
    ...chapter.subChapters.map((item) => item.subChapter.id),
  ]);

  if (!authReady || !router.isReady || !materialId) return null;
  if (!cls || !items.includes(materialId)) {
    return <main className="student-material-missing"><p>Materi tidak ditemukan.</p><button className="btn btn-primary" onClick={() => router.replace("/siswa")}>Kembali ke materi</button></main>;
  }

  const session = getSession();
  const goTo = (id: string) => { void router.push(`/siswa/materi/${encodeURIComponent(id)}`); };

  return (
    <div className="sifora-app student-article-page">
      <Head><title>{`Materi — SINBAR`}</title><meta name="description" content="Baca materi pembelajaran SINBAR." /></Head>
      <header className="student-article-topbar">
        <button type="button" className="btn btn-ghost" onClick={() => router.push("/siswa")}><span className="ms ms-sm">arrow_back</span>Kembali ke daftar materi</button>
        <span>{cls.name} · {cls.subject}</span>
      </header>
      <div className="student-article-shell">
        <StudentSidebar active="materi" onNavigate={(tab) => { if (tab === "materi") router.push("/siswa"); else router.push(`/siswa?tab=${tab}`); }} />
      <main className="student-article-main">
        <StudentMaterialView
          path={path}
          selectedId={materialId}
          articleOnly
          onSelect={goTo}
          onComplete={(id) => { setDb((previous) => ({ ...previous, completedSubIds: { ...previous.completedSubIds, [id]: true } })); showToast("Materi ditandai selesai"); }}
          onGoToAssignment={(id) => router.push(`/siswa?tab=tugas&assignment=${encodeURIComponent(id)}`)}
        />
        <p className="student-article-byline">Dibaca oleh {session?.name || "Siswa"}</p>
      </main>
      </div>
    </div>
  );
}
