import type { NextApiRequest, NextApiResponse } from "next";
import {
  createClass,
  addStudent,
  addStudentsBulk,
  toggleStudent,
  addMaterial,
  deleteMaterial,
  addAssignment,
  saveGrades,
} from "../../../lib/repo";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { action, payload } = req.body || {};
  try {
    let result: unknown;
    switch (action) {
      case "createClass":
        result = await createClass(payload);
        break;
      case "addStudent":
        result = await addStudent(payload);
        break;
      case "addStudentsBulk":
        result = await addStudentsBulk(payload);
        break;
      case "toggleStudent":
        result = await toggleStudent(payload);
        break;
      case "addMaterial":
        result = await addMaterial(payload);
        break;
      case "deleteMaterial":
        result = await deleteMaterial(payload.materialId);
        break;
      case "addAssignment":
        result = await addAssignment(payload);
        break;
      case "saveGrades":
        result = await saveGrades(payload);
        break;
      default:
        return res.status(400).json({ error: `Action tidak dikenal: ${action}` });
    }
    res.status(200).json({ ok: true, result });
  } catch (err) {
    console.error("[api/guru/action]", action, err);
    res.status(500).json({ error: String(err) });
  }
}
