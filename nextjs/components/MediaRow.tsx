import React, { useState } from "react";
import { extractYT } from "../lib/lmsTypes";

export default function MediaRow({
  photoUrl,
  youtubeUrl,
  title,
}: {
  photoUrl: string;
  youtubeUrl: string;
  title: string;
}) {
  const ytId = extractYT(youtubeUrl);
  const [imgHidden, setImgHidden] = useState(false);
  const [ytThumbHidden, setYtThumbHidden] = useState(false);

  const showPhoto = Boolean(photoUrl && !imgHidden);
  const showVideo = Boolean(ytId);
  const invalidVideo = Boolean(youtubeUrl?.trim() && !ytId);

  if (!showPhoto && !showVideo && !invalidVideo) return null;

  return (
    <div className="media-row">
      {showPhoto && (
        <img src={photoUrl} alt={title} onError={() => setImgHidden(true)} />
      )}

      {showVideo && ytId && (
        <a
          className={`yt-link-card ${ytThumbHidden ? "no-thumb" : ""}`}
          href={`https://www.youtube.com/watch?v=${ytId}`}
          target="_blank"
          rel="noreferrer"
          title={`Tonton video: ${title}`}
        >
          {!ytThumbHidden && (
            <img
              src={`https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`}
              alt={`Thumbnail video ${title}`}
              onError={() => setYtThumbHidden(true)}
            />
          )}
          <span className="yt-link-overlay">
            <span className="yt-play-badge">
              <span className="ms ms-fill">play_arrow</span>
            </span>
            <span className="yt-link-copy">
              <strong>Tonton video di YouTube</strong>
              <span>{title}</span>
            </span>
          </span>
        </a>
      )}

      {invalidVideo && (
        <div className="media-fallback">
          <span className="ms ms-sm">videocam_off</span>
          <div>
            <strong>Video belum bisa ditampilkan</strong>
            <p>Tautan video pada materi ini tidak valid atau tidak didukung.</p>
          </div>
        </div>
      )}
    </div>
  );
}
