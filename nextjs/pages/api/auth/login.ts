import type { NextApiRequest, NextApiResponse } from "next";
import { api, convexClient } from "../../../lib/convexServer";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const identifier = typeof req.body?.identifier === "string" ? req.body.identifier : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!identifier.trim() || !password) {
    return res.status(400).json({ error: "Email/NIS dan kata sandi wajib diisi" });
  }

  const user = await convexClient.query(api.auth.login, { identifier, password });
  if (!user) return res.status(401).json({ error: "Kredensial tidak cocok" });
  return res.status(200).json({ ok: true, user });
}
