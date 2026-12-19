import { mutation } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { hashPassword } from "./lib/password";
import { v } from "convex/values";

const DAY = 24 * 60 * 60 * 1000;

/**
 * Isi database awal. Setiap sandi harus diberikan secara eksplisit dan di-hash.
 */
export const run = mutation({
  args: { teacherPassword: v.string(), studentPassword: v.string() },
  handler: async (ctx, args) => {
    if (args.teacherPassword.length < 12 || args.studentPassword.length < 12) {
      throw new Error("Sandi awal minimal 12 karakter.");
    }
    const existing = await ctx.db.query("users").first();
    if (existing) return { seeded: false };

    const now = Date.now();

    const teacherId = await ctx.db.insert("users", {
      role: "GURU",
      identifier: "198701152010011001",
      email: "budi.santoso@sinbar.local",
      passwordHash: await hashPassword(args.teacherPassword),
      fullName: "Budi Santoso, S.Kom.",
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    const studentNames = [
      "Aditya Nugraha",
      "Citria Ayu Lestari",
      "Fajar Ramadhan",
      "Nabila Putri Zahra",
      "Raka Pratama",
      "Wahyu Setiaji",
      "Gilang Permitra",
      "Muhammad Farhan",
      "Dinda Ayu Safitri",
      "Salsabila Rahma",
      "Bagas Saputra",
      "Intan Permatasari",
      "Muhammad Fauzan Akbar",
      "Rani Oktaviani",
      "Agus Setiawan",
      "Dewi Anggraini",
      "Fikri Maulana",
      "Putri Wulandari",
    ];

    const studentIds: Id<"users">[] = [];
    for (let i = 0; i < studentNames.length; i++) {
      const nis = `2425${String(i + 1).padStart(4, "0")}`;
      const id = await ctx.db.insert("users", {
        role: "SISWA",
        identifier: nis,
        email: `${nis}@sinbar.local`,
        passwordHash: await hashPassword(args.studentPassword),
        fullName: studentNames[i],
        isActive: true,
        createdAt: now,
        updatedAt: now,
      });
      studentIds.push(id);
    }

    const classSpecs = [
      { name: "X RPL 1", subject: "Informatika", term: "2026/2027 • Ganjil", from: 0, to: 6 },
      { name: "X RPL 2", subject: "Pemrograman Web", term: "2026/2027 • Ganjil", from: 6, to: 10 },
      { name: "XI RPL 1", subject: "Informatika", term: "2026/2027 • Ganjil", from: 10, to: 14 },
      { name: "XI TKJ 1", subject: "Jaringan Komputer", term: "2026/2027 • Ganjil", from: 14, to: 18 },
    ];

    const classIds: Id<"classes">[] = [];
    for (const spec of classSpecs) {
      const classId = await ctx.db.insert("classes", {
        teacherId,
        name: spec.name,
        subject: spec.subject,
        academicTerm: spec.term,
        createdAt: now,
        updatedAt: now,
      });
      classIds.push(classId);

      for (let i = spec.from; i < spec.to; i++) {
        await ctx.db.insert("enrollments", {
          classId,
          studentId: studentIds[i],
          status: "ACTIVE",
          joinedAt: now,
        });
      }
    }

    const firstClass = classIds[0];
    const firstClassStudents = studentIds.slice(0, 6);

    const material1 = await ctx.db.insert("materials", {
      classId: firstClass,
      authorId: teacherId,
      title: "Dasar HTML Modern",
      description:
        "Mengenal struktur dokumen HTML5, elemen semantik, dan cara menyusun halaman web yang rapi.",
      youtubeUrl: "https://www.youtube.com/watch?v=UB1O30fR-EE",
      youtubeVideoId: "UB1O30fR-EE",
      orderIndex: 0,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("materials", {
      classId: firstClass,
      authorId: teacherId,
      title: "CSS Layout dengan Flexbox",
      description:
        "Belajar menyusun layout responsif menggunakan flexbox, gap, alignment, dan media query.",
      photoUrl: "https://placehold.co/800x450?text=Flexbox",
      orderIndex: 1,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    });

    const assignment1 = await ctx.db.insert("assignments", {
      classId: firstClass,
      createdById: teacherId,
      title: "Membuat Landing Page Responsif",
      instruction:
        "Buat landing page sederhana dengan header, hero section, dan footer. Gunakan HTML semantik dan CSS eksternal.",
      submissionType: "LINK",
      deadline: now + 7 * DAY,
      status: "PUBLISHED",
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("assignments", {
      classId: firstClass,
      createdById: teacherId,
      title: "Latihan Flexbox",
      instruction: "Susun 6 kartu materi menjadi grid responsif menggunakan flexbox.",
      submissionType: "LINK",
      deadline: now + 14 * DAY,
      status: "PUBLISHED",
      createdAt: now,
      updatedAt: now,
    });

    const components = ["tugas1", "kuis1", "praktik"];
    for (let i = 0; i < firstClassStudents.length; i++) {
      for (let j = 0; j < components.length; j++) {
        await ctx.db.insert("grades", {
          classId: firstClass,
          studentId: firstClassStudents[i],
          gradedById: teacherId,
          component: components[j],
          score: 75 + ((i * 3 + j * 7) % 25),
          feedback: "Terus tingkatkan ketelitian dan kerapian.",
          updatedAt: now,
        });
      }
    }

    await ctx.db.insert("materialProgressNotes", {
      materialId: material1,
      studentId: firstClassStudents[0],
      isCompleted: true,
      personalNote: "HTML5 punya banyak tag semantik yang memudahkan aksesibilitas.",
      completedAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("submissions", {
      assignmentId: assignment1,
      studentId: firstClassStudents[0],
      submissionUrl: "https://example.com/landing-page-aditya",
      note: "Sudah saya deploy ke Netlify.",
      submittedAt: now,
      updatedAt: now,
    });

    return { seeded: true };
  },
});
