import type { NextApiRequest, NextApiResponse } from "next";
import { saveProgress, submitAssignment } from "../../../lib/repo";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { action, payload } = req.body || {};
  try {
    let result: unknown;
    switch (action) {
      case "saveProgress":
        result = await saveProgress(payload);
        break;
      case "submitAssignment":
        result = await submitAssignment(payload);
        break;
      default:
        return res.status(400).json({ error: `Action tidak dikenal: ${action}` });
    }
    res.status(200).json({ ok: true, result });
  } catch (err) {
    console.error("[api/siswa/action]", action, err);
    res.status(500).json({ error: String(err) });
  }
}
