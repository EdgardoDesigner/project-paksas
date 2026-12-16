import type { NextApiRequest, NextApiResponse } from "next";
import fs from "fs";
import path from "path";

const DB_FILE = path.join(process.cwd(), ".sifora-lms-db.json");
let memoryFallback: unknown = null;

function readLocalDb(): unknown {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, "utf8");
      return JSON.parse(raw);
    }
  } catch {
    // Fallback to memory
  }
  return memoryFallback;
}

function writeLocalDb(data: unknown): void {
  memoryFallback = data;
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf8");
  } catch {
    // Ignore filesystem write errors in read-only environments
  }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === "GET") {
    const localData = readLocalDb();
    return res.status(200).json({ ok: true, source: "local", data: localData });
  }

  if (req.method === "PUT" || req.method === "POST") {
    const payload = req.body;
    if (!payload || typeof payload !== "object" || !Array.isArray(payload.classes)) {
      return res.status(400).json({ ok: false, error: "Invalid LMS state payload" });
    }

    writeLocalDb(payload);
    return res.status(200).json({ ok: true, source: "local" });
  }

  res.setHeader("Allow", ["GET", "PUT", "POST"]);
  return res.status(405).json({ ok: false, error: `Method ${req.method} Not Allowed` });
}