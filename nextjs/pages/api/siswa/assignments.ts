import type { NextApiRequest, NextApiResponse } from "next";
import { api, convexClient } from "../../../lib/convexServer";

function responseError(res: NextApiResponse, error: unknown) {
  const message = error instanceof Error ? error.message : "Permintaan tidak dapat diproses";
  const status = message.includes("UNAUTHORIZED") ? 401
    : message.includes("FORBIDDEN") ? 403
      : message.includes("NOT_FOUND") ? 404
        : 400;
  return res.status(status).json({ error: message.replace(/^(UNAUTHORIZED|FORBIDDEN|NOT_FOUND|INVALID):\s*/, "") });
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const token = req.cookies.sinbar_session;
  if (!token) return res.status(401).json({ error: "Silakan masuk sebagai siswa." });

  try {
    if (req.method === "GET") {
      const data = await convexClient.query(api.siswa.assignmentsForStudent, { token });
      return res.status(200).json(data);
    }

    if (req.method === "POST") {
      if (typeof req.body?.quizId === "string") {
        const answers = req.body?.answers && typeof req.body.answers === "object" ? req.body.answers : {};
        const result = await convexClient.mutation(api.siswa.submitQuiz, { token, quizId: req.body.quizId as any, answers });
        return res.status(200).json({ ok: true, result });
      }
      const { assignmentId, link, answerText } = req.body || {};
      if (typeof assignmentId !== "string" || (typeof link !== "string") || (typeof answerText !== "string")) {
        return res.status(400).json({ error: "Isi tautan atau jawaban tugas sebelum menyerahkan." });
      }
      const result = await convexClient.mutation(api.siswa.submitAssignment, {
        token,
        assignmentId: assignmentId as any,
        link: link.trim() || undefined,
        answerText: answerText.trim() || undefined,
      });
      return res.status(200).json({ ok: true, result });
    }

    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed" });
  } catch (error) {
    return responseError(res, error);
  }
}
