import type { NextApiRequest, NextApiResponse } from "next";
import { api, convexClient } from "../../../lib/convexServer";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { action, payload } = req.body || {};
  if (!action || !payload || typeof payload !== "object") {
    return res.status(400).json({ error: "Action dan payload wajib diisi" });
  }
  try {
    let result: unknown;
    switch (action) {
      case "createClass":
        result = await convexClient.mutation(api.guru.createClass, payload);
        break;
      case "addStudent":
        result = await convexClient.mutation(api.guru.addStudent, payload);
        break;
      case "addStudentsBulk":
        result = await convexClient.mutation(api.guru.addStudentsBulk, payload);
        break;
      case "toggleStudent":
        result = await convexClient.mutation(api.guru.toggleStudent, payload);
        break;
      case "addMaterial":
        result = await convexClient.mutation(api.guru.addMaterial, payload);
        break;
      case "deleteMaterial":
        result = await convexClient.mutation(api.guru.deleteMaterial, payload);
        break;
      case "addAssignment":
        result = await convexClient.mutation(api.guru.addAssignment, {
          ...payload,
          deadline: payload.deadline ? new Date(`${payload.deadline}T00:00:00Z`).getTime() : undefined,
        });
        break;
      case "saveGrades":
        result = await convexClient.mutation(api.guru.saveGrades, payload);
        break;
      default:
        return res.status(400).json({ error: `Action tidak dikenal: ${action}` });
    }
    res.status(200).json({ ok: true, result });
  } catch (err) {
    console.error("[api/guru/action]", action, err);
    res.status(400).json({ error: err instanceof Error ? err.message : "Permintaan tidak valid" });
  }
}
