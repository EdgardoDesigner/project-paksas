import { FormEvent, useEffect, useState } from "react";

export interface SubmitPayload {
  link: string;
  answerText: string;
  attachments: any[];
  checklistDone: boolean;
}

export default function StudentAssignmentView({
  assignment,
  teacherName,
  studentName,
  submission,
  onBack,
  onSubmit,
}: {
  assignment: any;
  teacherName: string;
  studentName: string;
  submission?: any;
  classComments: any[];
  privateComments: any[];
  onBack: () => void;
  onSubmit: (payload: SubmitPayload) => boolean;
  onUnsubmit: () => void;
  onAddClassComment: (body: string) => void;
  onAddPrivateComment: (body: string) => void;
}) {
  const [link, setLink] = useState(submission?.link || "");
  const [answerText, setAnswerText] = useState(submission?.answerText || "");

  useEffect(() => {
    setLink(submission?.link || "");
    setAnswerText(submission?.answerText || "");
  }, [assignment.id, submission]);

  const submitted = Boolean(
    submission?.submittedAt || submission?.submittedAtIso || submission?.link || submission?.answerText,
  );
  const graded = typeof submission?.score === "number";
  const status = graded ? "Dinilai" : submitted ? "Sudah diserahkan" : "Belum diserahkan";

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!link.trim() && !answerText.trim()) return;
    onSubmit({ link: link.trim(), answerText: answerText.trim(), attachments: [], checklistDone: true });
  }

  return (
    <section className="mx-auto max-w-3xl space-y-5">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-900">
        <span aria-hidden="true">←</span> Kembali ke daftar tugas
      </button>
      <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="min-w-0">
            <p className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-blue-600">TUGAS KELAS</p>
            <h1 className="text-2xl font-extrabold leading-tight text-slate-900">{assignment.title}</h1>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              {teacherName} • Tenggat {new Date(assignment.deadline).toLocaleDateString("id-ID", { dateStyle: "long" })}
            </p>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${graded ? "bg-emerald-100 text-emerald-700" : submitted ? "bg-blue-100 text-blue-700" : "bg-amber-100 text-amber-700"}`}>
            {status}
          </span>
        </div>

        <div className="space-y-3 py-6 text-[15px] leading-7 text-slate-700">
          <h2 className="font-extrabold text-slate-900">Instruksi tugas</h2>
          <p className="whitespace-pre-line">{assignment.instruction || "Tidak ada instruksi tambahan."}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 rounded-xl bg-slate-50 p-4 sm:p-5">
          <div>
            <label htmlFor="submission-link" className="mb-1.5 block text-sm font-bold text-slate-700">Tautan hasil tugas</label>
            <input id="submission-link" type="url" value={link} onChange={(event) => setLink(event.target.value)} placeholder="https://..." className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
          </div>
          <div>
            <label htmlFor="submission-answer" className="mb-1.5 block text-sm font-bold text-slate-700">Jawaban atau catatan</label>
            <textarea id="submission-answer" value={answerText} onChange={(event) => setAnswerText(event.target.value)} rows={4} placeholder="Tulis ringkasan jawabanmu..." className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm leading-6 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs text-slate-500">Dikirim sebagai {studentName}</p>
            <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700">{submitted ? "Perbarui pengumpulan" : "Serahkan tugas"}</button>
          </div>
        </form>
      </article>
    </section>
  );
}
