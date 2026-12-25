import type { NextApiRequest, NextApiResponse } from "next";
import { api, convexClient } from "../../../lib/convexServer";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const token = req.cookies.sinbar_session;
  if (!token) return res.status(401).json({ error: "Silakan masuk sebagai admin." });
  try {
    if (req.method === "GET") {
      if (req.query.resource === "classes") return res.status(200).json(await convexClient.query(api.admin.listClasses, { token }));
      return res.status(200).json(await convexClient.query(api.admin.listUsers, { token }));
    }
    if (req.method === "POST") {
      const { role, identifier, fullName, email, password, classId } = req.body || {};
      if (!["SUPER_ADMIN", "GURU", "SISWA"].includes(role) || typeof identifier !== "string" || typeof fullName !== "string" || typeof password !== "string" || (email !== undefined && typeof email !== "string") || (classId !== undefined && typeof classId !== "string")) {
        return res.status(400).json({ error: "Lengkapi peran, nama, ID, dan sandi dengan benar." });
      }
      const user = await convexClient.mutation(api.admin.createUser, { token, role, identifier, fullName, email, password, classId });
      return res.status(201).json({ user });
    }
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Permintaan admin gagal.";
    const status = message.includes("UNAUTHORIZED") ? 401 : message.includes("FORBIDDEN") ? 403 : 400;
    return res.status(status).json({ error: message.replace(/^(UNAUTHORIZED|FORBIDDEN|INVALID):\s*/, "") });
  }
}
