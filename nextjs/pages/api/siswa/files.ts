import type { NextApiRequest, NextApiResponse } from "next";
import { api, convexClient } from "../../../lib/convexServer";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const token = req.cookies.sinbar_session;
  if (!token) return res.status(401).json({ error: "Silakan masuk kembali sebagai siswa." });

  try {
    const body = req.body || {};
    if (body.action === "prepare") {
      const kind = body.kind === "image" ? "image" : body.kind === "document" ? "document" : null;
      if (!kind) return res.status(400).json({ error: "Jenis file tidak didukung." });
      const uploadUrl = await convexClient.mutation(api.files.generateUploadUrl, { token, kind });
      return res.status(200).json({ uploadUrl });
    }
    if (body.action === "register") {
      if (typeof body.storageId !== "string" || typeof body.assignmentId !== "string" || typeof body.submissionId !== "string" || typeof body.fileName !== "string" || typeof body.mimeType !== "string") {
        return res.status(400).json({ error: "Informasi file belum lengkap." });
      }
      const result = await convexClient.mutation(api.files.registerFile, {
        token,
        storageId: body.storageId as any,
        assignmentId: body.assignmentId as any,
        submissionId: body.submissionId as any,
        fileName: body.fileName,
        mimeType: body.mimeType,
        originalSize: Number(body.originalSize) || 0,
        compressedSize: Number(body.compressedSize) || 0,
      });
      return res.status(200).json({ ok: true, result });
    }
    return res.status(400).json({ error: "Permintaan file tidak dikenali." });
  } catch (error) {
    if (req.body?.action === "register" && typeof req.body.storageId === "string") {
      try {
        await convexClient.mutation(api.files.discardUpload, { token, storageId: req.body.storageId as any });
      } catch {
        // Kegagalan pembersihan tidak mengubah pesan utama untuk siswa.
      }
    }
    const message = error instanceof Error ? error.message : "File belum dapat disimpan.";
    const code = message.match(/^(UNAUTHORIZED|FORBIDDEN|NOT_FOUND|INVALID):/i)?.[1]?.toUpperCase();
    const status = code === "UNAUTHORIZED" ? 401 : code === "FORBIDDEN" ? 403 : code === "NOT_FOUND" ? 404 : 400;
    return res.status(status).json({ error: message.replace(/^(UNAUTHORIZED|FORBIDDEN|NOT_FOUND|INVALID):\s*/i, "") });
  }
}
