import type { NextApiRequest, NextApiResponse } from "next";
import { api, convexClient } from "../../../lib/convexServer";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const token = req.cookies.sinbar_session;
  try {
    if (token) await convexClient.mutation(api.auth.logout, { token });
  } catch (error) {
    console.error("[api/auth/logout]", error);
  }
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  res.setHeader("Set-Cookie", `sinbar_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`);
  return res.status(200).json({ ok: true });
}
