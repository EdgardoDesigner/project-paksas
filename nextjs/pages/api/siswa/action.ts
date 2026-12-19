import type { NextApiRequest, NextApiResponse } from "next";
import { api, convexClient } from "../../../lib/convexServer";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { action, payload } = req.body || {};
  const token = req.cookies.sinbar_session;
  if (!token) return res.status(401).json({ error: "Silakan masuk sebagai siswa." });
  if (!action || !payload || typeof payload !== "object") {
    return res.status(400).json({ error: "Action dan payload wajib diisi" });
  }
  try {
    let result: unknown;
    switch (action) {
      case "saveProgress":
        result = await convexClient.mutation(api.siswa.saveProgress, { ...payload, token });
        break;
      case "submitAssignment":
        result = await convexClient.mutation(api.siswa.submitAssignment, { ...payload, token });
        break;
      default:
        return res.status(400).json({ error: `Action tidak dikenal: ${action}` });
    }
    res.status(200).json({ ok: true, result });
  } catch (err) {
    console.error("[api/siswa/action]", action, err);
    const message = err instanceof Error ? err.message : "Permintaan tidak valid";
    res.status(message.includes("UNAUTHORIZED") ? 401 : message.includes("FORBIDDEN") ? 403 : 400).json({ error: message });
  }
}
