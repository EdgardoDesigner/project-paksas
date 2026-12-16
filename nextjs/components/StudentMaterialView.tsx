import React from "react";
import ArticleContent from "./ArticleContent";
import MediaRow from "./MediaRow";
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
  articleOnly?: boolean;
}

type MaterialSelection =
  | { type: "chapter"; chapter: ChapterProgress }
  | {
      type: "subchapter";
      chapter: ChapterProgress;
      subChapter: SubChapterProgress;
    };

function statusMeta(status: LearningStatus) {
  if (status === "completed") {
    return { icon: "check_circle", label: "Selesai", badge: "b-green" };
  }
  if (status === "locked") {
    return { icon: "lock", label: "Terkunci", badge: "b-gray" };
  }
  return { icon: "menu_book", label: "Siap dipelajari", badge: "b-blue" };
}

function StatusBadge({ status }: { status: LearningStatus }) {
  const meta = statusMeta(status);
  return (
    <span className={`badge ${meta.badge}`}>
      <span className="ms ms-sm">{meta.icon}</span>
      {meta.label}
    </span>
  );
}

function findSelection(
  path: ChapterProgress[],
  id: string | null,
): MaterialSelection | null {
  if (!id) return null;

  for (const chapter of path) {
    if (chapter.chapter.id === id) {
      return { type: "chapter", chapter };
    }
    const subChapter = chapter.subChapters.find(
      (item) => item.subChapter.id === id,
    );
    if (subChapter) {
      return { type: "subchapter", chapter, subChapter };
    }
  }

  return null;
}

function LockNotice({
  blockedBy,
  reason,
  onSelect,
  onGoToAssignment,
}: {
  blockedBy?: BlockedBy;
  reason?: string;
  onSelect: (id: string) => void;
  onGoToAssignment: (assignmentId: string) => void;
}) {
  return (
    <div className="material-lock-notice">
      <div className="material-lock-icon">
        <span className="ms ms-lg">lock</span>
      </div>
      <div style={{ minWidth: 0 }}>
        <div className="material-lock-title">Materi masih terkunci</div>
        <p>{reason || "Selesaikan prasyarat sebelumnya untuk membuka materi ini."}</p>
        {blockedBy?.type === "assignment" && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onGoToAssignment(blockedBy.id)}
          >
            <span className="ms ms-sm">assignment</span>
            <span>Buka tugas prasyarat</span>
          </button>
        )}
        {(blockedBy?.type === "subchapter" || blockedBy?.type === "chapter") &&
          blockedBy && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onSelect(blockedBy.id)}
            >
              <span className="ms ms-sm">arrow_back</span>
              <span>Buka prasyarat</span>
            </button>
          )}
      </div>
    </div>
  );
}

export default function StudentMaterialView({
  path,
  selectedId,
  onSelect,
  onComplete,
  onGoToAssignment,
  articleOnly = false,
}: StudentMaterialViewProps) {
  const allIds = path.flatMap((chapter) => [
    chapter.chapter.id,
    ...chapter.subChapters.map((subChapter) => subChapter.subChapter.id),
  ]);

  const allSubChapters = path.flatMap((chapter) => chapter.subChapters);
  const firstAvailable =
    allSubChapters.find((item) => item.status === "unlocked")?.subChapter.id ||
    allSubChapters.find((item) => item.status === "completed")?.subChapter.id ||
    path.find((chapter) => chapter.status === "unlocked")?.chapter.id ||
    path[0]?.chapter.id;

  const effectiveId =
    selectedId && allIds.includes(selectedId) ? selectedId : firstAvailable;

  const selection = findSelection(path, effectiveId || null);

  const flatItems = path.flatMap((chapter) => [
    {
      id: chapter.chapter.id,
      title: chapter.chapter.title,
      status: chapter.status,
    },
    ...chapter.subChapters.map((item) => ({
      id: item.subChapter.id,
      title: item.subChapter.title,
      status: item.status,
    })),
  ]);

  const currentIndex = flatItems.findIndex((item) => item.id === effectiveId);
  const previous = currentIndex > 0 ? flatItems[currentIndex - 1] : null;
  const next =
    currentIndex >= 0 && currentIndex < flatItems.length - 1
      ? flatItems[currentIndex + 1]
      : null;

  return (
    <div className={`material-layout${articleOnly ? " article-only" : ""}`}>
      <aside className="card material-outline">
        <div className="card-head" style={{ marginBottom: 10 }}>
          <div>
            <div className="card-title" style={{ fontSize: 15 }}>
              Daftar Materi
            </div>
            <div className="card-sub">Ikuti sub-bab secara berurutan</div>
          </div>
        </div>

        <div className="material-outline-list">
          {path.map((chapter) => {
            const chapterMeta = statusMeta(chapter.status);
            const chapterActive = effectiveId === chapter.chapter.id;

            return (
              <div key={chapter.chapter.id} className="material-chapter-group">
                <button
                  type="button"
                  className={`material-outline-item material-chapter-item ${
                    chapterActive ? "active" : ""
                  } ${chapter.status}`}
                  onClick={() => onSelect(chapter.chapter.id)}
                >
                  <span className="ms ms-sm">{chapterMeta.icon}</span>
                  <span className="material-outline-copy">
                    <span className="material-outline-title">
                      {chapter.chapter.title}
                    </span>
                    <span className="material-outline-meta">
                      {chapter.completedCount}/{chapter.totalCount || 1} sub-bab
                      selesai
                    </span>
                  </span>
                </button>

                {chapter.subChapters.length > 0 && (
                  <div className="material-sub-outline">
                    {chapter.subChapters.map((item) => {
                      const meta = statusMeta(item.status);
                      const active = effectiveId === item.subChapter.id;

                      return (
                        <button
                          key={item.subChapter.id}
                          type="button"
                          className={`material-outline-item material-sub-item ${
                            active ? "active" : ""
                          } ${item.status}`}
                          onClick={() => onSelect(item.subChapter.id)}
                          aria-label={item.reason || item.subChapter.title}
                        >
                          <span className="ms ms-sm">{meta.icon}</span>
                          <span className="material-outline-copy">
                            <span className="material-outline-title">
                              {item.subChapter.title}
                            </span>
                            <span className="material-outline-meta">
                              {item.subChapter.readTime} • {meta.label}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </aside>

      <article className="card material-reader">
        {!selection ? (
          <div className="empty-state">Belum ada materi untuk kelas ini.</div>
        ) : (
          <>
            <div className="material-reader-inner">
              <div className="material-reader-kicker">
                {selection.type === "chapter"
                  ? "Pengantar Bab"
                  : selection.chapter.chapter.title}
              </div>

              <div className="material-reader-title-row">
                <h1>
                  {selection.type === "chapter"
                    ? selection.chapter.chapter.title
                    : selection.subChapter.subChapter.title}
                </h1>
                <StatusBadge
                  status={
                    selection.type === "chapter"
                      ? selection.chapter.status
                      : selection.subChapter.status
                  }
                />
              </div>

              <div className="material-reader-meta">
                <span>
                  <span className="ms ms-sm">schedule</span>
                  {selection.type === "chapter"
                    ? selection.chapter.chapter.readTime
                    : selection.subChapter.subChapter.readTime}
                </span>
                <span>
                  <span className="ms ms-sm">person</span>
                  {selection.chapter.chapter.description ? "Materi kelas" : "Guru"}
                </span>
              </div>

              {(selection.type === "chapter"
                ? selection.chapter.chapter.description
                : selection.subChapter.subChapter.description) && (
                <p className="material-reader-lead">
                  {selection.type === "chapter"
                    ? selection.chapter.chapter.description
                    : selection.subChapter.subChapter.description}
                </p>
              )}

              <MediaRow
                photoUrl={
                  selection.type === "chapter"
                    ? selection.chapter.chapter.photoUrl
                    : selection.subChapter.subChapter.photoUrl
                }
                youtubeUrl={
                  selection.type === "chapter"
                    ? selection.chapter.chapter.youtubeUrl
                    : selection.subChapter.subChapter.youtubeUrl
                }
                title={
                  selection.type === "chapter"
                    ? selection.chapter.chapter.title
                    : selection.subChapter.subChapter.title
                }
              />

              {(selection.type === "chapter"
                ? selection.chapter.chapter.highlight
                : selection.subChapter.subChapter.highlight) && (
                <div className="article-reading-callout">
                  <span className="ms ms-sm">lightbulb</span>
                  <div>
                    <strong>Poin penting</strong>
                    <p>
                      {selection.type === "chapter"
                        ? selection.chapter.chapter.highlight
                        : selection.subChapter.subChapter.highlight}
                    </p>
                  </div>
                </div>
              )}

              <ArticleContent
                body={
                  selection.type === "chapter"
                    ? selection.chapter.chapter.articleBody
                    : selection.subChapter.subChapter.articleBody
                }
              />

              {selection.type === "subchapter" && (
                <>
                  {selection.subChapter.status === "completed" && (
                    <div className="material-complete-notice">
                      <span className="ms">check_circle</span>
                      <span>Sub-bab ini sudah selesai. Lanjutkan ke materi berikutnya.</span>
                    </div>
                  )}

                  {selection.subChapter.status === "locked" && (
                    <LockNotice
                      blockedBy={selection.subChapter.blockedBy}
                      reason={selection.subChapter.reason}
                      onSelect={onSelect}
                      onGoToAssignment={onGoToAssignment}
                    />
                  )}

                  {selection.subChapter.status === "unlocked" && (
                    <div className="material-action-row">
                      <button
                        type="button"
                        className="btn btn-success"
                        onClick={() => onComplete(selection.subChapter.subChapter.id)}
                      >
                        <span className="ms ms-sm">check</span>
                        <span>Tandai sub-bab selesai</span>
                      </button>
                      <span className="material-action-hint">
                        Selesaikan untuk membuka sub-bab berikutnya.
                      </span>
                    </div>
                  )}
                </>
              )}

              {selection.type === "chapter" && (
                <>
                  {selection.chapter.status === "locked" && (
                    <LockNotice
                      blockedBy={selection.chapter.blockedBy}
                      reason={selection.chapter.reason}
                      onSelect={onSelect}
                      onGoToAssignment={onGoToAssignment}
                    />
                  )}

                  {selection.chapter.status !== "locked" &&
                    selection.chapter.chapter.subChapters.length === 0 &&
                    selection.chapter.status !== "completed" && (
                      <div className="material-action-row">
                        <button
                          type="button"
                          className="btn btn-success"
                          onClick={() => onComplete(selection.chapter.chapter.id)}
                        >
                          <span className="ms ms-sm">check</span>
                          <span>Tandai bab selesai</span>
                        </button>
                      </div>
                    )}

                  {selection.chapter.status === "unlocked" &&
                    selection.chapter.chapter.subChapters.length > 0 && (
                      <div className="material-next-hint">
                        <span className="ms ms-sm">arrow_forward</span>
                        <span>
                          Pilih sub-bab pertama di daftar materi untuk mulai membaca.
                        </span>
                      </div>
                    )}
                </>
              )}

              <div className="material-pager">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={!previous}
                  onClick={() => previous && onSelect(previous.id)}
                >
                  <span className="ms ms-sm">chevron_left</span>
                  <span>Sebelumnya</span>
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={!next}
                  onClick={() => next && onSelect(next.id)}
                >
                  <span>Berikutnya</span>
                  <span className="ms ms-sm">chevron_right</span>
                </button>
              </div>
            </div>
          </>
        )}
      </article>
    </div>
  );
}
