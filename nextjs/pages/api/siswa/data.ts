import type { NextApiRequest, NextApiResponse } from "next";
import { siswaBootstrap } from "../../../lib/repo";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  try {
    const data = await siswaBootstrap();
    res.status(200).json(data);
  } catch (err) {
    console.error("[api/siswa/data]", err);
    res.status(500).json({ error: String(err) });
  }
}
