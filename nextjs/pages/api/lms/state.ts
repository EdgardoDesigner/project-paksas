import type { NextApiRequest, NextApiResponse } from "next";
import { api, convexClient } from "../../../lib/convexServer";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === "GET") {
    const data = await convexClient.query(api.lmsState.get, {});
    return res.status(200).json({ ok: true, source: "convex", data });
  }

  if (req.method === "PUT" || req.method === "POST") {
    const payload = req.body;
    if (!payload || typeof payload !== "object" || !Array.isArray(payload.classes)) {
      return res.status(400).json({ ok: false, error: "Invalid LMS state payload" });
    }

    await convexClient.mutation(api.lmsState.save, { payload });
    return res.status(200).json({ ok: true, source: "convex" });
  }

  res.setHeader("Allow", ["GET", "PUT", "POST"]);
  return res.status(405).json({ ok: false, error: `Method ${req.method} Not Allowed` });
}
