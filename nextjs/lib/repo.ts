import { pool } from "./db";

// ---------------------------------------------------------------------------
// Identitas demo (belum ada autentikasi): guru pertama & siswa pertama di DB.
// ---------------------------------------------------------------------------

export async function getDemoTeacher() {
  const r = await pool.query(
    `SELECT id, full_name AS name FROM "User" WHERE role = 'GURU' ORDER BY id LIMIT 1`
  );
  if (!r.rows.length) throw new Error("Belum ada user GURU di database");
  return r.rows[0] as { id: number; name: string };
}

export async function getDemoStudent() {
  const r = await pool.query(
    `SELECT id, identifier AS nis, full_name AS name FROM "User" WHERE role = 'SISWA' ORDER BY id LIMIT 1`
  );
  if (!r.rows.length) throw new Error("Belum ada user SISWA di database");
  return r.rows[0] as { id: number; nis: string; name: string };
}

const COMPONENT_LABELS: Record<string, string> = {
  tugas1: "Tugas 1",
  tugas2: "Tugas 2",
  kuis1: "Kuis 1",
  kuis2: "Kuis 2",
  praktik: "Praktik",
  uts: "UTS",
  uas: "UAS",
};

function labelComponent(component: string) {
  return COMPONENT_LABELS[component] || component;
}

function extractYouTubeId(url?: string | null) {
  if (!url) return null;
  const m = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/
  );
  return m ? m[1] : null;
}

// ---------------------------------------------------------------------------
// Bootstrap data untuk tampilan GURU
// ---------------------------------------------------------------------------

export async function guruBootstrap() {
  const classes = await pool.query(
    `SELECT id, name, subject, academic_term AS term
     FROM "Class" ORDER BY id`
  );

  const result: any[] = [];
  for (const c of classes.rows) {
    const students = await pool.query(
      `SELECT u.id, u.identifier AS nis, u.full_name AS name, ce.status
       FROM "ClassEnrollment" ce
       JOIN "User" u ON u.id = ce.student_id
       WHERE ce.class_id = $1
       ORDER BY u.full_name`,
      [c.id]
    );

    const grades = await pool.query(
      `SELECT student_id, component, score, feedback
       FROM "Grade" WHERE class_id = $1`,
      [c.id]
    );

    const materials = await pool.query(
      `SELECT id, title, COALESCE(description, '') AS description,
              photo_url, youtube_url, is_published
       FROM "Material" WHERE class_id = $1
       ORDER BY order_index, id`,
      [c.id]
    );

    const assignments = await pool.query(
      `SELECT a.id, a.title, COALESCE(a.instruction, '') AS instruction,
              to_char(a.deadline, 'YYYY-MM-DD') AS deadline, a.status,
              (SELECT count(*)::int FROM "Submission" s WHERE s.assignment_id = a.id) AS submitted
       FROM "Assignment" a WHERE a.class_id = $1
       ORDER BY a.id`,
      [c.id]
    );

    const scoreMap: Record<number, Record<string, number | null>> = {};
    for (const g of grades.rows) {
      if (!scoreMap[g.student_id]) scoreMap[g.student_id] = {};
      scoreMap[g.student_id][g.component] = g.score;
    }

    result.push({
      id: c.id,
      name: c.name,
      subject: c.subject,
      term: c.term || "-",
      students: students.rows.map((s: any) => ({
        id: s.id,
        nis: s.nis,
        name: s.name,
        active: s.status === "ACTIVE",
        scores: scoreMap[s.id] || {},
      })),
      materials: materials.rows.map((m: any) => ({
        id: m.id,
        title: m.title,
        description: m.description,
        photoUrl: m.photo_url || "",
        youtubeUrl: m.youtube_url || "",
        published: m.is_published,
      })),
      assignments: assignments.rows.map((a: any) => ({
        id: a.id,
        title: a.title,
        instruction: a.instruction,
        deadline: a.deadline || "",
        submitted: a.submitted,
        status: a.status === "PUBLISHED" ? "Published" : a.status,
      })),
    });
  }

  return { classes: result };
}

// ---------------------------------------------------------------------------
// Bootstrap data untuk tampilan SISWA
// ---------------------------------------------------------------------------

export async function siswaBootstrap(studentId?: number) {
  const student = studentId
    ? (
        await pool.query(
          `SELECT id, identifier AS nis, full_name AS name FROM "User" WHERE id = $1 AND role = 'SISWA'`,
          [studentId]
        )
      ).rows[0] || (await getDemoStudent())
    : await getDemoStudent();

  const classes = await pool.query(
    `SELECT c.id, c.name, c.subject, COALESCE(t.full_name, '-') AS teacher
     FROM "ClassEnrollment" ce
     JOIN "Class" c ON c.id = ce.class_id
     LEFT JOIN "User" t ON t.id = c.teacher_id
     WHERE ce.student_id = $1 AND ce.status = 'ACTIVE'
     ORDER BY c.id`,
    [student.id]
  );

  const result: any[] = [];
  for (const c of classes.rows) {
    const materials = await pool.query(
      `SELECT m.id, m.title, COALESCE(m.description, '') AS description,
              m.photo_url, m.youtube_url,
              COALESCE(mp.is_completed, false) AS is_completed,
              COALESCE(mp.personal_note, '') AS personal_note
       FROM "Material" m
       LEFT JOIN "MaterialProgressNote" mp
         ON mp.material_id = m.id AND mp.student_id = $2
       WHERE m.class_id = $1 AND m.is_published = true
       ORDER BY m.order_index, m.id`,
      [c.id, student.id]
    );

    const assignments = await pool.query(
      `SELECT a.id, a.title, COALESCE(a.instruction, '') AS instruction,
              to_char(a.deadline, 'YYYY-MM-DD') AS deadline,
              s.submission_url, s.note AS submission_note,
              to_char(s.updated_at, 'YYYY-MM-DD') AS submitted_at
       FROM "Assignment" a
       LEFT JOIN "Submission" s
         ON s.assignment_id = a.id AND s.student_id = $2
       WHERE a.class_id = $1
       ORDER BY a.id`,
      [c.id, student.id]
    );

    const grades = await pool.query(
      `SELECT component, score, COALESCE(feedback, '') AS feedback
       FROM "Grade" WHERE class_id = $1 AND student_id = $2
       ORDER BY component`,
      [c.id, student.id]
    );

    result.push({
      id: c.id,
      name: c.name,
      subject: c.subject,
      teacher: c.teacher,
      materials: materials.rows.map((m: any) => ({
        id: m.id,
        title: m.title,
        description: m.description,
        photoUrl: m.photo_url || "",
        youtubeUrl: m.youtube_url || "",
        isCompleted: m.is_completed,
        note: m.personal_note,
      })),
      assignments: assignments.rows.map((a: any) => ({
        id: a.id,
        title: a.title,
        instruction: a.instruction,
        deadline: a.deadline || "",
        submission:
          a.submitted_at || a.submission_url || a.submission_note
            ? {
                link: a.submission_url || "",
                note: a.submission_note || "",
                updatedAt: a.submitted_at || "",
              }
            : null,
      })),
      grades: grades.rows.map((g: any) => ({
        component: labelComponent(g.component),
        score: g.score,
        note: g.feedback,
      })),
    });
  }

  return { student, classes: result };
}

// ---------------------------------------------------------------------------
// Mutasi dari GURU
// ---------------------------------------------------------------------------

export async function createClass(input: { name: string; subject: string; term?: string }) {
  const teacher = await getDemoTeacher();
  const term = input.term || "2026/2027 • Ganjil";
  const ins = await pool.query(
    `INSERT INTO "Class" (teacher_id, name, subject, academic_term)
     VALUES ($1, $2, $3, $4) RETURNING id`,
    [teacher.id, input.name, input.subject, term]
  );
  const classId = ins.rows[0].id;

  // Demo: siswa utama otomatis didaftarkan agar kelas baru langsung terlihat.
  const student = await getDemoStudent();
  await pool.query(
    `INSERT INTO "ClassEnrollment" (class_id, student_id)
     VALUES ($1, $2) ON CONFLICT DO NOTHING`,
    [classId, student.id]
  );

  return { id: classId };
}

export async function addStudent(input: {
  classId: number;
  name: string;
  nis?: string;
}) {
  let nis = (input.nis || "").trim();
  if (!nis) {
    // Pastikan NIS hasil generate benar-benar unik (impor massal aman).
    do {
      nis = `26${Date.now().toString().slice(-6)}${Math.floor(Math.random() * 9000 + 1000)}`;
    } while ((await pool.query(`SELECT 1 FROM "User" WHERE identifier = $1`, [nis])).rows.length);
  }

  const existing = await pool.query(
    `SELECT id FROM "User" WHERE identifier = $1`,
    [nis]
  );

  let studentId: number;
  if (existing.rows.length) {
    studentId = existing.rows[0].id;
  } else {
    const email = `${nis}@sinbar.local`;
    const ins = await pool.query(
      `INSERT INTO "User" (role, identifier, email, password_hash, full_name)
       VALUES ('SISWA', $1, $2, 'demo', $3) RETURNING id`,
      [nis, email, input.name]
    );
    studentId = ins.rows[0].id;
  }

  await pool.query(
    `INSERT INTO "ClassEnrollment" (class_id, student_id)
     VALUES ($1, $2) ON CONFLICT DO NOTHING`,
    [input.classId, studentId]
  );

  return { id: studentId, nis };
}

export async function addStudentsBulk(input: { classId: number; names: string[] }) {
  let added = 0;
  for (const name of input.names) {
    const clean = name.trim();
    if (!clean) continue;
    await addStudent({ classId: input.classId, name: clean });
    added++;
  }
  return { added };
}

export async function toggleStudent(input: { classId: number; studentId: number }) {
  await pool.query(
    `UPDATE "ClassEnrollment"
     SET status = CASE WHEN status = 'ACTIVE'
                       THEN 'INACTIVE'::enrollment_status
                       ELSE 'ACTIVE'::enrollment_status END
     WHERE class_id = $1 AND student_id = $2`,
    [input.classId, input.studentId]
  );
  return { ok: true };
}

export async function addMaterial(input: {
  classId: number;
  title: string;
  description: string;
  photoUrl?: string;
  youtubeUrl?: string;
}) {
  const teacher = await getDemoTeacher();
  const ins = await pool.query(
    `INSERT INTO "Material"
       (class_id, author_id, title, description, photo_url, youtube_url, youtube_video_id, is_published)
     VALUES ($1, $2, $3, $4, $5, $6, $7, true)
     RETURNING id`,
    [
      input.classId,
      teacher.id,
      input.title,
      input.description,
      input.photoUrl || null,
      input.youtubeUrl || null,
      extractYouTubeId(input.youtubeUrl),
    ]
  );
  return { id: ins.rows[0].id };
}

export async function deleteMaterial(materialId: number) {
  await pool.query(`DELETE FROM "Material" WHERE id = $1`, [materialId]);
  return { ok: true };
}

export async function addAssignment(input: {
  classId: number;
  title: string;
  instruction?: string;
  deadline?: string;
}) {
  const teacher = await getDemoTeacher();
  const ins = await pool.query(
    `INSERT INTO "Assignment"
       (class_id, created_by_id, title, instruction, submission_type, deadline, status)
     VALUES ($1, $2, $3, $4, 'LINK', $5, 'PUBLISHED')
     RETURNING id`,
    [
      input.classId,
      teacher.id,
      input.title,
      input.instruction || input.title,
      input.deadline || null,
    ]
  );
  return { id: ins.rows[0].id };
}

export async function saveGrades(input: {
  classId: number;
  updates: { studentId: number; component: string; score: number | null }[];
}) {
  const teacher = await getDemoTeacher();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const u of input.updates) {
      await client.query(
        `INSERT INTO "Grade" (class_id, student_id, graded_by_id, component, score)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (class_id, student_id, component)
         DO UPDATE SET score = EXCLUDED.score,
                       graded_by_id = EXCLUDED.graded_by_id,
                       updated_at = now()`,
        [input.classId, u.studentId, teacher.id, u.component, u.score]
      );
    }
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
  return { saved: input.updates.length };
}

// ---------------------------------------------------------------------------
// Mutasi dari SISWA
// ---------------------------------------------------------------------------

export async function saveProgress(input: {
  studentId?: number;
  materialId: number;
  completed: boolean;
  note?: string;
}) {
  const student = input.studentId
    ? { id: input.studentId }
    : await getDemoStudent();

  await pool.query(
    `INSERT INTO "MaterialProgressNote"
       (material_id, student_id, is_completed, personal_note, completed_at)
     VALUES ($1, $2, $3, $4, CASE WHEN $3 THEN now() ELSE NULL END)
     ON CONFLICT (material_id, student_id)
     DO UPDATE SET is_completed = EXCLUDED.is_completed,
                   personal_note = EXCLUDED.personal_note,
                   completed_at = EXCLUDED.completed_at,
                   updated_at = now()`,
    [input.materialId, student.id, input.completed, input.note || ""]
  );
  return { ok: true };
}

export async function submitAssignment(input: {
  studentId?: number;
  assignmentId: number;
  link?: string;
  note?: string;
}) {
  const student = input.studentId
    ? { id: input.studentId }
    : await getDemoStudent();

  const res = await pool.query(
    `INSERT INTO "Submission" (assignment_id, student_id, submission_url, note)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (assignment_id, student_id)
     DO UPDATE SET submission_url = EXCLUDED.submission_url,
                   note = EXCLUDED.note,
                   updated_at = now()
     RETURNING to_char(updated_at, 'YYYY-MM-DD') AS updated_at`,
    [input.assignmentId, student.id, input.link || null, input.note || null]
  );

  return { updatedAt: res.rows[0]?.updated_at || "" };
}
