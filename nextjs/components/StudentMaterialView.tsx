import React, { useEffect, useRef, useState } from "react";
import ArticleContent from "./ArticleContent";
import MediaRow from "./MediaRow";
import SbIcon from "./SbIcon";
import {
  BlockedBy,
  ChapterProgress,
  LearningStatus,
  SubChapterProgress,
} from "../lib/learning";

interface StudentMaterialViewProps {
  path: ChapterProgress[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onComplete: (id: string) => void;
  onGoToAssignment: (assignmentId: string) => void;
  /** true = tampilan baca artikel penuh; false = daftar jalur belajar. */
  articleOnly?: boolean;
  teacherName?: string;
}

interface FlatItem {
  id: string;
  title: string;
  status: LearningStatus;
  reason?: string;
  blockedBy?: BlockedBy;
}

/** Satu bentuk data untuk bab maupun sub-bab agar render artikel tidak bercabang. */
interface CurrentItem extends FlatItem {
  kind: "chapter" | "subchapter";
  kicker: string;
  chapterTitle: string;
  readTime: string;
  description: string;
  highlight: string;
  articleBody: string;
  photoUrl: string;
  youtubeUrl: string;
  hasSubChapters: boolean;
  firstSubChapter?: SubChapterProgress;
}

function findCurrent(path: ChapterProgress[], id: string | null): CurrentItem | null {
  if (!id) return null;
  for (const progress of path) {
    const chapter = progress.chapter;
    if (chapter.id === id) {
      return {
        id: chapter.id,
        kind: "chapter",
        title: chapter.title,
        kicker: "Pengantar bab",
        chapterTitle: chapter.title,
        status: progress.status,
        reason: progress.reason,
        blockedBy: progress.blockedBy,
        readTime: chapter.readTime,
        description: chapter.description,
        highlight: chapter.highlight,
        articleBody: chapter.articleBody,
        photoUrl: chapter.photoUrl,
        youtubeUrl: chapter.youtubeUrl,
        hasSubChapters: progress.subChapters.length > 0,
        firstSubChapter: progress.subChapters[0],
      };
    }
    const sub = progress.subChapters.find((item) => item.subChapter.id === id);
    if (sub) {
      const data = sub.subChapter;
      return {
        id: data.id,
        kind: "subchapter",
        title: data.title,
        kicker: chapter.title,
        chapterTitle: chapter.title,
        status: sub.status,
        reason: sub.reason,
        blockedBy: sub.blockedBy,
        readTime: data.readTime,
        description: data.description,
        highlight: data.highlight,
        articleBody: data.articleBody,
        photoUrl: data.photoUrl,
        youtubeUrl: data.youtubeUrl,
        hasSubChapters: false,
      };
    }
  }
  return null;
}

function statusPill(status: LearningStatus) {
  if (status === "completed") return { label: "Selesai", tone: "sb-pill-green" };
  if (status === "locked") return { label: "Terkunci", tone: "sb-pill-gray" };
  return { label: "Siap dipelajari", tone: "sb-pill-blue" };
}

function StateIcon({ status, current = false }: { status: LearningStatus; current?: boolean }) {
  if (status === "completed") return <span className="sb-state-ico sb-state-done"><SbIcon name="check" small /></span>;
  if (status === "locked") return <span className="sb-state-ico sb-state-lock"><SbIcon name="lock" small /></span>;
  return <span className="sb-state-ico sb-state-open"><SbIcon name={current ? "dot" : "circle"} small /></span>;
}

function initials(name?: string) {
  if (!name) return "G";
  return name
    .replace(/^(pak|bu|bapak|ibu)\s+/i, "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

/* ------------------------------------------------------------------ */
/* Daftar jalur belajar (tab Materi di halaman kelas)                   */
/* ------------------------------------------------------------------ */

function PathList({ path, onSelect }: { path: ChapterProgress[]; onSelect: (id: string) => void }) {
  if (!path.length) {
    return <div className="empty-state">Belum ada materi untuk kelas ini.</div>;
  }
  return (
    <div className="sb-main">
      {path.map((progress) => {
        const chapterPill = statusPill(progress.status);
        const hasSubs = progress.subChapters.length > 0;
        return (
          <section key={progress.chapter.id} className="sb-chapter" aria-label={progress.chapter.title}>
            <div className="sb-chapter-head">
              <h2>{progress.chapter.title}</h2>
              <span className={`sb-pill ${hasSubs ? "sb-pill-blue" : chapterPill.tone}`}>
                {hasSubs ? `${progress.completedCount} dari ${progress.totalCount} sub bab selesai` : chapterPill.label}
              </span>
            </div>
            {(!hasSubs || progress.chapter.articleBody?.trim()) && (
              <button
                type="button"
                className="sb-row"
                onClick={() => onSelect(progress.chapter.id)}
                aria-label={progress.reason || `Pengantar ${progress.chapter.title}`}
              >
                <StateIcon status={progress.status} />
                <span className="sb-row-copy">
                  <span className="sb-row-title">{hasSubs ? "Pengantar bab" : progress.chapter.title}</span>
                  <span className="sb-row-meta">{progress.chapter.readTime}</span>
                </span>
                <span className={`sb-pill ${chapterPill.tone}`}>{chapterPill.label}</span>
              </button>
            )}
            {progress.subChapters.map((item, index) => {
              const pill = statusPill(item.status);
              return (
                <button
                  key={item.subChapter.id}
                  type="button"
                  className="sb-row"
                  onClick={() => onSelect(item.subChapter.id)}
                  aria-label={item.reason ? `${item.subChapter.title}. ${item.reason}` : item.subChapter.title}
                >
                  <StateIcon status={item.status} />
                  <span className="sb-row-copy">
                    <span className="sb-row-title">{`${index + 1}. ${item.subChapter.title}`}</span>
                    <span className="sb-row-meta">
                      {item.status === "locked" && item.reason ? item.reason : item.subChapter.readTime}
                    </span>
                  </span>
                  <span className={`sb-pill ${pill.tone}`}>{pill.label}</span>
                </button>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Tampilan baca artikel                                                */
/* ------------------------------------------------------------------ */

function LockedScreen({
  item,
  onSelect,
  onGoToAssignment,
}: {
  item: CurrentItem;
  onSelect: (id: string) => void;
  onGoToAssignment: (assignmentId: string) => void;
}) {
  const blocked = item.blockedBy;
  return (
    <div className="sb-locked" role="status">
      <div className="sb-locked-ico"><SbIcon name="lock" /></div>
      <h1>{item.kind === "chapter" ? "Bab ini masih terkunci" : "Sub bab ini masih terkunci"}</h1>
      <p>
        {item.reason || "Selesaikan prasyarat sebelumnya untuk membuka materi ini."} Materi dibuka berurutan supaya
        pemahaman tidak terlewat.
      </p>
      <div className="sb-gate-actions">
        {blocked?.type === "assignment" && (
          <button type="button" className="sb-btn" onClick={() => onGoToAssignment(blocked.id)}>
            <SbIcon name="task" small />
            Buka tugas prasyarat
          </button>
        )}
        {(blocked?.type === "subchapter" || blocked?.type === "chapter") && (
          <button type="button" className="sb-btn" onClick={() => onSelect(blocked.id)}>
            <SbIcon name="back" small />
            {`Kembali ke ${blocked.title}`}
          </button>
        )}
      </div>
    </div>
  );
}

function Reader({
  path,
  selectedId,
  onSelect,
  onComplete,
  onGoToAssignment,
  teacherName,
}: Omit<StudentMaterialViewProps, "articleOnly">) {
  const allSubs = path.flatMap((progress) => progress.subChapters);
  const flat: FlatItem[] = path.flatMap((progress) => [
    {
      id: progress.chapter.id,
      title: progress.chapter.title,
      status: progress.status,
      reason: progress.reason,
      blockedBy: progress.blockedBy,
    },
    ...progress.subChapters.map((item) => ({
      id: item.subChapter.id,
      title: item.subChapter.title,
      status: item.status,
      reason: item.reason,
      blockedBy: item.blockedBy,
    })),
  ]);

  const firstAvailable =
    allSubs.find((item) => item.status === "unlocked")?.subChapter.id ||
    allSubs.find((item) => item.status === "completed")?.subChapter.id ||
    path.find((progress) => progress.status === "unlocked")?.chapter.id ||
    path[0]?.chapter.id ||
    null;

  const effectiveId = selectedId && flat.some((item) => item.id === selectedId) ? selectedId : firstAvailable;
  const current = findCurrent(path, effectiveId);

  const index = flat.findIndex((item) => item.id === effectiveId);
  const previous = index > 0 ? flat[index - 1] : null;
  const next = index >= 0 && index < flat.length - 1 ? flat[index + 1] : null;

  const [tocOpen, setTocOpen] = useState(true);
  const [reachedEnd, setReachedEnd] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // Daftar isi: terbuka di layar lebar, tertutup (lembar bawah) di HP.
  useEffect(() => {
    setTocOpen(window.matchMedia("(min-width: 901px)").matches);
  }, []);

  const readable = Boolean(current && current.status !== "locked");

  // Tombol selesai baru aktif setelah pembaca menggulir sampai akhir artikel.
  useEffect(() => {
    setReachedEnd(false);
    const node = sentinelRef.current;
    if (!readable || !node) return;
    if (typeof IntersectionObserver === "undefined") {
      setReachedEnd(true);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) setReachedEnd(true);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [effectiveId, readable]);

  if (!current) {
    return <div className="empty-state">Belum ada materi untuk kelas ini.</div>;
  }

  const doneCount = allSubs.filter((item) => item.status === "completed").length;
  const isMobile = () => typeof window !== "undefined" && window.matchMedia("(max-width: 900px)").matches;
  const pick = (id: string) => {
    if (isMobile()) setTocOpen(false);
    onSelect(id);
  };

  const canComplete = current.kind === "subchapter" || !current.hasSubChapters;
  const completed = current.status === "completed";
  const nextLocked = Boolean(next && next.status === "locked");

  return (
    <div className="sb-reader">
      {tocOpen && (
        <>
          <button type="button" className="sb-toc-scrim" aria-label="Tutup daftar isi" onClick={() => setTocOpen(false)} />
          <nav className="sb-toc" aria-label="Daftar isi">
            <div className="sb-toc-head">{`Progres: ${doneCount} dari ${allSubs.length} sub bab selesai`}</div>
            {path.map((progress) => (
              <div key={progress.chapter.id} className="sb-toc-group">
                <button
                  type="button"
                  className={`sb-toc-item is-chapter${effectiveId === progress.chapter.id ? " is-active" : ""}${progress.status === "locked" ? " is-locked" : ""}`}
                  aria-current={effectiveId === progress.chapter.id ? "page" : undefined}
                  aria-label={progress.reason ? `${progress.chapter.title}. ${progress.reason}` : progress.chapter.title}
                  onClick={() => pick(progress.chapter.id)}
                >
                  <StateIcon status={progress.status} current={effectiveId === progress.chapter.id} />
                  <span>{progress.chapter.title}</span>
                </button>
                {progress.subChapters.map((item) => (
                  <button
                    key={item.subChapter.id}
                    type="button"
                    className={`sb-toc-item is-sub${effectiveId === item.subChapter.id ? " is-active" : ""}${item.status === "locked" ? " is-locked" : ""}`}
                    aria-current={effectiveId === item.subChapter.id ? "page" : undefined}
                    aria-label={item.reason ? `${item.subChapter.title}. ${item.reason}` : item.subChapter.title}
                    onClick={() => pick(item.subChapter.id)}
                  >
                    <StateIcon status={item.status} current={effectiveId === item.subChapter.id} />
                    <span>{item.subChapter.title}</span>
                  </button>
                ))}
              </div>
            ))}
            <p className="sb-toc-note">
              Sub bab berikutnya terbuka setelah Anda selesai membaca. Bab berikutnya terbuka setelah tugas prasyaratnya diserahkan.
            </p>
          </nav>
        </>
      )}

      <div className="sb-reader-main">
        <div className="sb-reader-bar">
          <button type="button" className="sb-btn sb-btn-ghost" style={{ minHeight: 44 }} aria-expanded={tocOpen} onClick={() => setTocOpen((open) => !open)}>
            <SbIcon name="menu" small />
            Daftar isi
          </button>
        </div>

        {!readable ? (
          <LockedScreen item={current} onSelect={onSelect} onGoToAssignment={onGoToAssignment} />
        ) : (
          <article className="sb-article">
            <div className="sb-kicker">{current.kicker}</div>
            <h1>{current.title}</h1>
            {current.description && <p className="sb-lede">{current.description}</p>}
            <div className="sb-byline">
              <span className="sb-avatar" aria-hidden="true">{initials(teacherName)}</span>
              <div>
                <strong>{teacherName || "Guru"}</strong>
                <span className="sb-by-meta">{[current.readTime, current.chapterTitle].filter(Boolean).join(" · ")}</span>
              </div>
            </div>

            <MediaRow photoUrl={current.photoUrl} youtubeUrl={current.youtubeUrl} title={current.title} />

            {current.highlight && (
              <div className="sb-callout">
                <strong>Poin penting</strong>
                <p>{current.highlight}</p>
              </div>
            )}

            <ArticleContent body={current.articleBody || ""} />
            <div ref={sentinelRef} className="sb-end-sentinel" aria-hidden="true" />

            <section className="sb-gate" aria-live="polite">
              {completed ? (
                <div className="sb-gate-card is-done">
                  <div className="sb-gate-line">
                    <span className="sb-state-done"><SbIcon name="check" /></span>
                    <div>
                      <strong>{current.kind === "chapter" ? "Bab selesai" : "Sub bab selesai"}</strong>
                      <span className="sb-gate-text">
                        {!next
                          ? "Ini materi terakhir di kelas ini."
                          : nextLocked
                            ? `Berikutnya masih terkunci. ${next?.reason ?? ""}`
                            : `Berikutnya sudah terbuka: ${next?.title}.`}
                      </span>
                    </div>
                  </div>
                  <div className="sb-gate-actions">
                    {next && !nextLocked && (
                      <button type="button" className="sb-btn sb-btn-green" onClick={() => onSelect(next.id)}>
                        {`Lanjut: ${next.title}`}
                        <SbIcon name="forward" small />
                      </button>
                    )}
                    {next && nextLocked && next.blockedBy?.type === "assignment" && (
                      <button type="button" className="sb-btn" onClick={() => onGoToAssignment(next.blockedBy!.id)}>
                        <SbIcon name="task" small />
                        Buka tugas prasyarat
                      </button>
                    )}
                  </div>
                </div>
              ) : canComplete ? (
                <div className="sb-gate-card is-wait">
                  <div className="sb-gate-line">
                    <span className="sb-state-lock"><SbIcon name="lock" /></span>
                    <div>
                      <strong>{reachedEnd ? "Anda sudah sampai di akhir bacaan" : "Gulir sampai akhir untuk menyelesaikan"}</strong>
                      <span className="sb-gate-text">Materi berikutnya terbuka setelah Anda selesai membaca bagian ini.</span>
                    </div>
                  </div>
                  <div className="sb-gate-actions">
                    <button type="button" className="sb-btn" disabled={!reachedEnd} onClick={() => onComplete(current.id)}>
                      <SbIcon name="check" small />
                      Saya sudah selesai membaca
                    </button>
                  </div>
                </div>
              ) : (
                <div className="sb-gate-card is-wait">
                  <div className="sb-gate-line">
                    <span className="sb-state-open"><SbIcon name="steps" /></span>
                    <div>
                      <strong>Lanjutkan ke sub bab pertama</strong>
                      <span className="sb-gate-text">Bab ini selesai setelah semua sub bab dibaca.</span>
                    </div>
                  </div>
                  {current.firstSubChapter && current.firstSubChapter.status !== "locked" && (
                    <div className="sb-gate-actions">
                      <button type="button" className="sb-btn" onClick={() => onSelect(current.firstSubChapter!.subChapter.id)}>
                        {`Mulai: ${current.firstSubChapter.subChapter.title}`}
                        <SbIcon name="forward" small />
                      </button>
                    </div>
                  )}
                </div>
              )}
              <div className="sb-pager">
                <button type="button" className="sb-btn sb-btn-ghost" disabled={!previous} onClick={() => previous && onSelect(previous.id)}>
                  <SbIcon name="back" small />
                  Sebelumnya
                </button>
                <button type="button" className="sb-btn sb-btn-ghost" disabled={!next} onClick={() => next && onSelect(next.id)}>
                  Berikutnya
                  <SbIcon name="forward" small />
                </button>
              </div>
            </section>
          </article>
        )}
      </div>
    </div>
  );
}

export default function StudentMaterialView({
  articleOnly = false,
  ...props
}: StudentMaterialViewProps) {
  if (!articleOnly) {
    return <PathList path={props.path} onSelect={props.onSelect} />;
  }
  return <Reader {...props} />;
}
