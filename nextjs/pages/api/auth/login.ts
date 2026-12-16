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

  try {
    const result: any = await convexClient.mutation(api.auth.login, {
      identifier,
      password,
      userAgent: req.headers["user-agent"]?.slice(0, 300),
    });
    if (!result?.user) return res.status(401).json({ error: "Kredensial tidak cocok" });
    return res.status(200).json({ ok: true, user: result.user });
  } catch (err: any) {
    console.error("[api/auth/login]", err);
    if (err?.code === "UNAUTHORIZED") {
      return res.status(401).json({ error: err.message });
    }
    if (err instanceof Error) {
      return res.status(400).json({ error: err.message });
    }
    return res.status(400).json({ error: "Login gagal" });
  }
}
