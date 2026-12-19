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
    if (!result?.user || typeof result?.token !== "string") return res.status(401).json({ error: "Kredensial tidak cocok" });
    const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
    res.setHeader(
      "Set-Cookie",
      `sinbar_session=${encodeURIComponent(result.token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800${secure}`,
    );
    return res.status(200).json({ ok: true, user: result.user });
  } catch (err: any) {
    console.error("[api/auth/login]", err);
    const message = err instanceof Error ? err.message : "Login gagal";
    if (message.toLowerCase().includes("fetch failed")) {
      return res.status(503).json({ error: "Layanan login sementara tidak tersedia. Coba lagi sebentar." });
    }
    if (message.includes("UNAUTHORIZED")) return res.status(401).json({ error: "Email/NIS atau kata sandi salah." });
    if (err instanceof Error) {
      return res.status(message.includes("FORBIDDEN") ? 403 : 400).json({ error: message.replace(/^(INVALID|FORBIDDEN):\s*/, "") });
    }
    return res.status(400).json({ error: "Login gagal" });
  }
}
