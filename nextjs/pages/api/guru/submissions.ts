import type { NextApiRequest, NextApiResponse } from "next";
import { api, convexClient } from "../../../lib/convexServer";

function sendConvexError(res: NextApiResponse, error: unknown) {
  const raw = error instanceof Error ? error.message : "";
  const match = raw.match(/\b(UNAUTHORIZED|FORBIDDEN|NOT_FOUND|INVALID):\s*([^\n]+)/);
  const code = match?.[1];
  const detail = match?.[2]?.split(" at ")[0]?.trim();
  const status = code === "UNAUTHORIZED" ? 401
    : code === "FORBIDDEN" ? 403
      : code === "NOT_FOUND" ? 404
        : 400;
  const message = code === "FORBIDDEN"
    ? "Sesi ini bukan akun guru untuk tugas tersebut. Keluar lalu masuk kembali sebagai guru."
    : code === "UNAUTHORIZED"
      ? "Sesi berakhir. Masuk kembali sebagai guru."
      : detail || "Pengumpulan belum dapat dimuat.";
  return res.status(status).json({ error: message });
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const token = req.cookies.sinbar_session;
  if (!token) return res.status(401).json({ error: "Silakan masuk sebagai guru untuk membuka pengumpulan." });

  if (req.method === "GET") {
    try {
      const submissionId = typeof req.query.submissionId === "string" ? req.query.submissionId : "";
      if (submissionId) {
        const detail: any = await convexClient.query(api.submissions.detail, {
          token,
          submissionId: submissionId as any,
        });
        const files = await Promise.all((detail.files || []).map(async (file: any) => {
          try {
            const stored: any = await convexClient.query(api.files.getFileUrl, { token, fileId: file.id });
            return { ...file, url: stored.url };
          } catch {
            return { ...file, url: "" };
          }
        }));
        return res.status(200).json({ submission: { ...detail, files } });
      }

      const assignmentId = typeof req.query.assignmentId === "string" ? req.query.assignmentId : "";
      if (!assignmentId) return res.status(400).json({ error: "Pilih tugas yang ingin diperiksa." });
      const review = await convexClient.query(api.submissions.reviewAssignment, {
        token,
        assignmentId: assignmentId as any,
      });
      return res.status(200).json(review);
    } catch (error) {
      return sendConvexError(res, error);
    }
  }

  if (req.method === "POST") {
    const { action, submissionId, score, feedback } = req.body || {};
    if (action !== "grade" || typeof submissionId !== "string") {
      return res.status(400).json({ error: "Permintaan penilaian tidak lengkap." });
    }
    if (typeof score !== "number" || !Number.isFinite(score) || score < 0 || score > 100) {
      return res.status(400).json({ error: "Nilai harus berada pada rentang 0–100." });
    }
    if (feedback !== undefined && (typeof feedback !== "string" || feedback.length > 2000)) {
      return res.status(400).json({ error: "Umpan balik maksimal 2.000 karakter." });
    }
    try {
      const result = await convexClient.mutation(api.submissions.grade, {
        token,
        submissionId: submissionId as any,
        score,
        feedback,
      });
      return res.status(200).json({ ok: true, result });
    } catch (error) {
      return sendConvexError(res, error);
    }
  }

  res.setHeader("Allow", "GET, POST");
  return res.status(405).json({ error: "Method not allowed" });
}
