import type { NextApiRequest, NextApiResponse } from "next";
import { api, convexClient } from "../../../lib/convexServer";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const token = req.cookies.sinbar_session;
  if (!token) return res.status(401).json({ error: "Silakan masuk sebagai siswa." });
  try {
    const data = await convexClient.query(api.siswa.bootstrap, { token });
    res.status(200).json(data);
  } catch (err) {
    console.error("[api/siswa/data]", err);
    const message = err instanceof Error ? err.message : "Data tidak dapat dimuat";
    res.status(message.includes("FORBIDDEN") ? 403 : message.includes("UNAUTHORIZED") ? 401 : 500).json({ error: message });
  }
}
