import type { NextApiRequest, NextApiResponse } from "next";
import { api, convexClient } from "../../../lib/convexServer";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  try {
    const data = await convexClient.query(api.guru.bootstrap, {});
    res.status(200).json(data);
  } catch (err) {
    console.error("[api/guru/data]", err);
    res.status(500).json({ error: String(err) });
  }
}
