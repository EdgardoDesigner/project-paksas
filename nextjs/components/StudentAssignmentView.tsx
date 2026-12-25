import { useEffect, useRef, useState } from "react";
import SbIcon from "./SbIcon";
import type { Assignment, Submission } from "../lib/lmsTypes";

export interface SubmitPayload {
  link: string;
  answerText: string;
  attachments: File[];
  checklistDone: boolean;
}

type Draft = { id: string; name: string; sub: string; kind: "file" | "link" | "text"; url: string; file?: File };

const TAG: Record<Draft["kind"], string> = { file: "BRK", link: "URL", text: "TXT" };

function newId() {
  return `d-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function formatSize(bytes: number) {
  return bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** Susun lampiran draf dari data pengumpulan yang tersimpan. */
function draftsFromSubmission(submission?: Submission): Draft[] {
  const out: Draft[] = (submission?.attachments || []).map((a) => ({
    id: a.id,
    name: a.name || (a as any).fileName || "Lampiran",
    sub: a.kind === "link" ? "Tautan" : "Berkas",
    kind: a.kind === "link" ? "link" : "file",
    url: a.url,
  }));
  if (submission?.link) out.push({ id: "saved-link", name: submission.link, sub: "Tautan", kind: "link", url: submission.link });
  if (submission?.answerText) out.push({ id: "saved-text", name: "Jawaban teks", sub: `Teks · ${submission.answerText.trim().split(/\s+/).length} kata`, kind: "text", url: "" });
  return out;
}

export default function StudentAssignmentView({
  assignment,
  teacherName,
  studentName,
  submission,
  nextLockedLabel,
  onBack,
  onSubmit,
  onUnsubmit,
  saving,
  submitError,
}: {
  assignment: Assignment;
  teacherName: string;
  studentName: string;
  submission?: Submission;
  /** Nama bab/sub bab yang terbuka setelah tugas ini diserahkan (jika ada). */
  nextLockedLabel?: string;
  onBack: () => void;
  onSubmit: (payload: SubmitPayload) => boolean | Promise<boolean>;
  onUnsubmit: () => void;
  saving?: boolean;
  submitError?: string;
}) {
  const submitted = Boolean(submission?.submittedAt || submission?.submittedAtIso);
  const graded = typeof submission?.score === "number";
  const [drafts, setDrafts] = useState<Draft[]>(() => draftsFromSubmission(submission));
  const [menu, setMenu] = useState(false);
  const [linkMode, setLinkMode] = useState(false);
  const [textMode, setTextMode] = useState(false);
  const [linkValue, setLinkValue] = useState("");
  const [textValue, setTextValue] = useState("");
  const [localError, setLocalError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDrafts(draftsFromSubmission(submission));
    setMenu(false); setLinkMode(false); setTextMode(false);
  }, [assignment.id, submission]);

  const status = graded ? "Dinilai" : submitted ? "Diserahkan" : "Ditugaskan";
  const tone = graded || submitted ? "sb-pill-green" : "sb-pill-gray";
  const points = assignment.points ?? 100;
  const deadline = assignment.deadline ? new Date(assignment.deadline) : null;
  const overdue = !submitted && deadline ? deadline.getTime() < Date.now() : false;
  const canEdit = !submitted;
  const canSubmit = drafts.length > 0 && !(overdue && assignment.allowLate === false);

  function pickFiles(list: FileList | null) {
    if (!list) return;
    const allowed = new Set(["zip", "pdf", "txt", "doc", "docx", "ppt", "pptx", "xls", "xlsx", "jpg", "jpeg", "png", "webp"]);
    const files = Array.from(list);
    const invalid = files.find((file) => !allowed.has(file.name.split(".").pop()?.toLowerCase() || "") || file.size > 20 * 1024 * 1024);
    if (invalid) {
      setLocalError(`${invalid.name} tidak didukung atau melebihi 20 MB.`);
      return;
    }
    setLocalError("");
    const added: Draft[] = files.map((f) => ({ id: newId(), name: f.name, sub: `Berkas · ${formatSize(f.size)}`, kind: "file", url: "", file: f }));
    setDrafts((d) => [...d, ...added]);
    setMenu(false);
  }
  function addLink() {
    const url = linkValue.trim();
    if (!/^https?:\/\//i.test(url)) return;
    setDrafts((d) => [...d.filter((draft) => draft.kind !== "link"), { id: newId(), name: url, sub: "Tautan", kind: "link", url }]);
    setLinkValue(""); setLinkMode(false); setMenu(false);
  }
  function addText() {
    const text = textValue.trim();
    if (!text) return;
    setDrafts((d) => [...d.filter((x) => x.kind !== "text"), { id: newId(), name: "Jawaban teks", sub: `Teks · ${text.split(/\s+/).length} kata`, kind: "text", url: text }]);
    setTextValue(""); setTextMode(false); setMenu(false);
  }
  async function submit() {
    if (!canSubmit) return;
    const links = drafts.filter((d) => d.kind === "link");
    setLocalError("");
    try {
      const saved = await onSubmit({
        link: links[0]?.url || "",
        answerText: drafts.find((d) => d.kind === "text")?.url || "",
        attachments: drafts.filter((d) => d.kind === "file" && d.file).map((d) => d.file!),
        checklistDone: true,
      });
      if (!saved) setLocalError("Tugas belum berhasil diserahkan. Coba lagi.");
    } catch (error) {
      setLocalError(error instanceof Error ? error.message : "Tugas belum berhasil diserahkan.");
    }
  }

  const dueText = deadline ? deadline.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "Tanpa tenggat";

  return (
    <section className="sb-as" aria-label={assignment.title}>
      <button type="button" className="sb-as-back" onClick={onBack}><SbIcon name="back" /> Kembali ke daftar tugas</button>
      <div className="sb-as-grid">
        <div className="sb-as-main">
          <div className="sb-as-head">
            <span className="sb-as-head-ico" aria-hidden="true"><SbIcon name="task" /></span>
            <div>
              <h1>{assignment.title}</h1>
              <p>{teacherName}{assignment.createdAt ? ` · ${new Date(assignment.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}` : ""}</p>
            </div>
          </div>
          <div className="sb-as-meta">
            <span><b>{points}</b> poin</span>
            <span className={overdue ? "is-late" : "is-due"}>{overdue ? "Lewat tenggat" : "Tenggat"} {dueText}</span>
            {graded && <span className="sb-pill sb-pill-green">Nilai {submission?.score}/{points}</span>}
          </div>
          <p className="sb-as-text">{assignment.instruction || "Tidak ada instruksi tambahan."}</p>
          {(assignment.attachments || []).map((a) => (
            <a key={a.id} className="sb-as-file" href={a.url || "#"} target="_blank" rel="noopener noreferrer">
              <span className="sb-as-tag sb-as-tag-gray">{a.kind === "link" ? "URL" : "BRK"}</span>
              <span><strong>{a.name}</strong><small>Dari guru</small></span>
            </a>
          ))}
          {(submission?.teacherNote || submission?.feedback) && (
            <div className="sb-as-note"><strong>Catatan dari guru</strong><p>{submission.teacherNote || submission.feedback}</p></div>
          )}
        </div>

        <aside className="sb-as-work" aria-label="Tugas Anda">
          <div className="sb-as-work-head"><h2>Tugas Anda</h2><span className={`sb-pill ${tone}`}>{status}</span></div>
          {drafts.length === 0 && <p className="sb-as-hint">Belum ada lampiran. Tambahkan berkas, tautan, atau teks jawaban Anda.</p>}
          <ul className="sb-as-items">
            {drafts.map((d) => (
              <li key={d.id} className="sb-as-item">
                <span className={`sb-as-tag sb-as-tag-${d.kind}`}>{TAG[d.kind]}</span>
                <span className="sb-as-item-copy"><strong>{d.name}</strong><small>{d.sub}</small></span>
                {canEdit && <button type="button" className="sb-icon-btn" aria-label={`Hapus ${d.name}`} onClick={() => setDrafts((all) => all.filter((x) => x.id !== d.id))}><SbIcon name="close" /></button>}
              </li>
            ))}
          </ul>

          {canEdit && (
            <>
              <button type="button" className="sb-btn sb-btn-ghost" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>+ Tambahkan atau buat</button>
              {menu && !linkMode && !textMode && (
                <div className="sb-as-menu" role="menu">
                  <button type="button" role="menuitem" onClick={() => fileRef.current?.click()}><SbIcon name="task" /><span>Berkas</span></button>
                  <button type="button" role="menuitem" onClick={() => setLinkMode(true)}><SbIcon name="forward" /><span>Tautan</span></button>
                  <button type="button" role="menuitem" onClick={() => setTextMode(true)}><SbIcon name="steps" /><span>Teks jawaban</span></button>
                </div>
              )}
              <input ref={fileRef} type="file" accept=".zip,.pdf,.txt,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.jpg,.jpeg,.png,.webp" multiple hidden onChange={(e) => { pickFiles(e.target.files); e.target.value = ""; }} />
              {linkMode && (
                <div className="sb-as-inline">
                  <input className="sb-input" type="url" placeholder="https://..." aria-label="Alamat tautan" value={linkValue} onChange={(e) => setLinkValue(e.target.value)} autoFocus />
                  <div><button type="button" className="sb-btn sb-btn-sm" onClick={addLink} disabled={!/^https?:\/\//i.test(linkValue.trim())}>Tambah</button><button type="button" className="sb-btn sb-btn-ghost sb-btn-sm" onClick={() => setLinkMode(false)}>Batal</button></div>
                </div>
              )}
              {textMode && (
                <div className="sb-as-inline">
                  <textarea className="sb-input sb-textarea" rows={4} placeholder="Tulis jawabanmu..." aria-label="Teks jawaban" value={textValue} onChange={(e) => setTextValue(e.target.value)} autoFocus />
                  <div><button type="button" className="sb-btn sb-btn-sm" onClick={addText} disabled={!textValue.trim()}>Tambah</button><button type="button" className="sb-btn sb-btn-ghost sb-btn-sm" onClick={() => setTextMode(false)}>Batal</button></div>
                </div>
              )}
              {(localError || submitError) && <p className="sb-gf-error" role="alert">{localError || submitError}</p>}
              <button type="button" className="sb-btn" disabled={!canSubmit || saving} onClick={submit}>{saving ? "Mengirim…" : "Serahkan"}</button>
              <p className="sb-as-hint sb-as-center">
                {drafts.length === 0 ? "Tambahkan minimal satu lampiran untuk menyerahkan." : overdue && assignment.allowLate === false ? "Tenggat sudah lewat dan pengumpulan ditutup." : nextLockedLabel ? `Setelah diserahkan, ${nextLockedLabel} akan terbuka.` : `Dikirim sebagai ${studentName}.`}
              </p>
            </>
          )}
          {submitted && (
            <>
              <div className="sb-as-done"><SbIcon name="check" /><span>Diserahkan {submission?.submittedAt || ""}.{nextLockedLabel ? ` ${nextLockedLabel} sekarang terbuka.` : ""}</span></div>
              {!graded && !submission?.id && <button type="button" className="sb-btn sb-btn-ghost" onClick={onUnsubmit}>Batalkan pengiriman</button>}
            </>
          )}
        </aside>
      </div>
    </section>
  );
}
