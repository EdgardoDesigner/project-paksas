import type { NextApiRequest, NextApiResponse } from "next";
import { api, convexClient } from "../../../lib/convexServer";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { action, payload } = req.body || {};
  const token = req.cookies.sinbar_session;
  if (!token) return res.status(401).json({ error: "Silakan masuk sebagai guru." });
  if (!action || !payload || typeof payload !== "object") {
    return res.status(400).json({ error: "Action dan payload wajib diisi" });
  }
  try {
    let result: unknown;
    switch (action) {
      case "createClass":
        result = await convexClient.mutation(api.guru.createClass, { ...payload, token });
        break;
      case "addStudent":
        result = await convexClient.mutation(api.guru.addStudent, { ...payload, token });
        break;
      case "addStudentsBulk":
        result = await convexClient.mutation(api.guru.addStudentsBulk, { ...payload, token });
        break;
      case "toggleStudent":
        result = await convexClient.mutation(api.guru.toggleStudent, { ...payload, token });
        break;
      case "addMaterial":
        result = await convexClient.mutation(api.guru.addMaterial, { ...payload, token });
        break;
      case "deleteMaterial":
        result = await convexClient.mutation(api.guru.deleteMaterial, { ...payload, token });
        break;
      case "addAssignment":
        result = await convexClient.mutation(api.guru.addAssignment, {
          ...payload,
          token,
          deadline: payload.deadline ? new Date(`${payload.deadline}T00:00:00Z`).getTime() : undefined,
        });
        break;
      case "addQuiz":
        result = await convexClient.mutation(api.guru.addQuiz, { ...payload, token });
        break;
      case "saveGrades":
        result = await convexClient.mutation(api.guru.saveGrades, { ...payload, token });
        break;
      default:
        return res.status(400).json({ error: `Action tidak dikenal: ${action}` });
    }
    res.status(200).json({ ok: true, result });
  } catch (err) {
    console.error("[api/guru/action]", action, err);
    const message = err instanceof Error ? err.message : "Permintaan tidak valid";
    res.status(message.includes("UNAUTHORIZED") ? 401 : message.includes("FORBIDDEN") ? 403 : 400).json({ error: message });
  }
}
