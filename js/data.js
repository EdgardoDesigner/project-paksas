/* ============================================================
   SIFORA — Data Guru (client-side single source of truth)
   ============================================================ */
(function (window) {
  "use strict";

  const VERSION = 1;

  /* ---------- Kelas Guru ---------- */
  const classes = [
    { id: "x-rpl-1", name: "X RPL 1", mapel: "Informatika", pelajar: 27, warna: "#1e40af" },
    { id: "x-rpl-2", name: "X RPL 2", mapel: "Pemrograman Web", pelajar: 22, warna: "#3b82f6" },
    { id: "xi-rpl-1", name: "XI RPL 1", mapel: "Informatika", pelajar: 24, warna: "#6366f1" },
    { id: "xi-tkj-1", name: "XI TKJ 1", mapel: "Jaringan Komputer", pelajar: 18, warna: "#8b5cf6" },
  ];

  /* ---------- Siswa per kelas ---------- */
  const studentsByClass = {
    "x-rpl-1": [
      { id: "s1", nis: "24250101", name: "Aditya Nugraha", status: "aktif", email: "aditya.n@siswa.sifora.sch.id" },
      { id: "s2", nis: "24250102", name: "Citria Ayu Lestari", status: "aktif", email: "citria.a@siswa.sifora.sch.id" },
      { id: "s3", nis: "24250103", name: "Fajar Ramadhan", status: "aktif", email: "fajar.r@siswa.sifora.sch.id" },
      { id: "s4", nis: "24250104", name: "Nabila Putri Zahra", status: "aktif", email: "nabila.p@siswa.sifora.sch.id" },
      { id: "s5", nis: "24250105", name: "Raka Pratama", status: "aktif", email: "raka.p@siswa.sifora.sch.id" },
      { id: "s6", nis: "24250106", name: "Wahyu Setiaji", status: "aktif", email: "wahyu.s@siswa.sifora.sch.id" },
      { id: "s7", nis: "24250107", name: "Gilang permitra", status: "pending", email: "gilang.p@siswa.sifora.sch.id" },
      { id: "s8", nis: "24250108", name: "Muhammad Farhan", status: "nonaktif", email: "muhammad.f@siswa.sifora.sch.id" },
    ],
    "x-rpl-2": [
      { id: "s9", nis: "24250201", name: "Aldi Firmansyah", status: "aktif", email: "aldi.f@siswa.sifora.sch.id" },
      { id: "s10", nis: "24250202", name: "Dinda Ayu Safitri", status: "aktif", email: "dinda.a@siswa.sifora.sch.id" },
      { id: "s11", nis: "24250203", name: "Galih Permana", status: "aktif", email: "galih.p@siswa.sifora.sch.id" },
      { id: "s12", nis: "24250204", name: "Salsabila Rahma", status: "aktif", email: "salsabila.r@siswa.sifora.sch.id" },
      { id: "s13", nis: "24250205", name: "Yoga Pratama", status: "aktif", email: "yoga.p@siswa.sifora.sch.id" },
    ],
    "xi-rpl-1": [
      { id: "s14", nis: "24250301", name: "Bagas Saputra", status: "aktif", email: "bagas.s@siswa.sifora.sch.id" },
      { id: "s15", nis: "24250302", name: "Intan Permatasari", status: "aktif", email: "intan.p@siswa.sifora.sch.id" },
      { id: "s16", nis: "24250303", name: "Muhammad Fauzan Akbar", status: "aktif", email: "muhammad.fa@siswa.sifora.sch.id" },
      { id: "s17", nis: "24250304", name: "Rani Oktaviani", status: "aktif", email: "rani.o@siswa.sifora.sch.id" },
      { id: "s18", nis: "24250305", name: "Taufik Hidayat", status: "aktif", email: "taufik.h@siswa.sifora.sch.id" },
    ],
    "xi-tkj-1": [
      { id: "s19", nis: "24250401", name: "Agus Setiawan", status: "aktif", email: "agus.s@siswa.sifora.sch.id" },
      { id: "s20", nis: "24250402", name: "Dewi Anggraini", status: "aktif", email: "dewi.a@siswa.sifora.sch.id" },
      { id: "s21", nis: "24250403", name: "Fikri Maulana", status: "aktif", email: "fikri.m@siswa.sifora.sch.id" },
      { id: "s22", nis: "24250404", name: "Putri Wulandari", status: "aktif", email: "putri.w@siswa.sifora.sch.id" },
      { id: "s23", nis: "24250405", name: "Rio Febrian", status: "pending", email: "rio.f@siswa.sifora.sch.id" },
    ],
  };

  /* ---------- Mata Pelajaran ---------- */
  const subjects = [
    { id: "inf", name: "Informatika" },
    { id: "pweb", name: "Pemrograman Web" },
    { id: "mtk", name: "Matematika" },
    { id: "jarkom", name: "Jaringan Komputer" },
  ];

  /* ---------- Tugas ---------- */
  const assignments = [
    {
      id: "a1",
      title: "Membuat Landing Page Responsif",
      mapel: "pweb",
      kelas: "x-rpl-1",
      guru: "g1",
      deadline: "2026-12-08T23:59",
      status: "published",
      progress: { total: 27, submitted: 20, graded: 12 },
      instructions: "Buat landing page produk lokal menggunakan HTML, CSS, dan Flexbox/Grid. Wajib responsif pada lebar 360px, 768px, dan 1440px.",
    },
    {
      id: "a2",
      title: "Latihan Algoritma Perulangan",
      mapel: "inf",
      kelas: "x-rpl-1",
      guru: "g1",
      deadline: "2026-11-28T23:59",
      status: "published",
      progress: { total: 27, submitted: 22, graded: 15 },
      instructions: "Kerjakan 10 soal perulangan (for/while) pada lembar kerja digital. Sertakan pseudocode dan output program untuk setiap soal.",
    },
    {
      id: "a3",
      title: "Desain ERD Sistem Perpustakaan",
      mapel: "bdat",
      kelas: "xi-rpl-1",
      guru: "g3",
      deadline: "2026-12-12T23:59",
      status: "published",
      progress: { total: 24, submitted: 18, graded: 0 },
      instructions: "Rancang ERD untuk sistem peminjaman perpustakaan sekolah. Identifikasi entitas, atribut, relasi, kardinalitas, dan primary key.",
    },
    {
      id: "a4",
      title: "Konfigurasi VLAN pada Switch",
      mapel: "jarkom",
      kelas: "xi-tkj-1",
      guru: "g4",
      deadline: "2026-11-30T23:59",
      status: "published",
      progress: { total: 18, submitted: 15, graded: 10 },
      instructions: "Lakukan konfigurasi VLAN 10 (Guru) dan VLAN 20 (Siswa) pada switch laboratorium. Lampirkan dokumentasi langkah kerja.",
    },
    {
      id: "a5",
      title: "Kuis Persamaan Kuadrat",
      mapel: "mtk",
      kelas: "x-rpl-1",
      guru: "g7",
      deadline: "2026-12-05T15:00",
      status: "published",
      progress: { total: 27, submitted: 25, graded: 20 },
      instructions: "Kerjakan 15 soal persamaan kuadrat secara mandiri. Gunakan metode pemfaktoran, melengkapi kuadrat sempurna, atau rumus abc.",
    },
    {
      id: "a6",
      title: "Website Portofolio Pribadi",
      mapel: "pweb",
      kelas: "x-rpl-2",
      guru: "g8",
      deadline: "2026-12-15T23:59",
      status: "published",
      progress: { total: 22, submitted: 16, graded: 8 },
      instructions: "Bangun website portofolio pribadi minimal 3 halaman: Beranda, Proyek, dan Kontak. Gunakan desain yang konsisten.",
    },
    {
      id: "a7",
      title: "Normalisasi Database 3NF",
      mapel: "bdat",
      kelas: "xi-rpl-1",
      guru: "g3",
      deadline: "2026-12-18T23:59",
      status: "draft",
      progress: { total: 24, submitted: 5, graded: 0 },
      instructions: "Diberikan tabel mentah data penjualan. Lakukan normalisasi hingga bentuk 3NF, jelaskan setiap tahap dalam laporan PDF.",
    },
    {
      id: "a8",
      title: "Analisis Jaringan LAN Sekolah",
      mapel: "jarkom",
      kelas: "xi-tkj-1",
      guru: "g4",
      deadline: "2026-12-09T23:59",
      status: "published",
      progress: { total: 18, submitted: 12, graded: 8 },
      instructions: "Lakukan observasi topologi LAN di laboratorium. Gambarkan topologi fisik dan logis, lalu analisis kebutuhan bandwidth untuk 30 perangkat.",
    },
    {
      id: "a9",
      title: "Ringkasan Berpikir Komputasional",
      mapel: "inf",
      kelas: "x-rpl-2",
      guru: "g1",
      deadline: "2026-12-20T23:59",
      status: "draft",
      progress: { total: 22, submitted: 0, graded: 0 },
      instructions: "Buat ringkasan 2 halaman mengenai dekomposisi, pengenalan pola, abstraksi, dan algoritma. Sertakan satu contoh penerapan.",
    },
    {
      id: "a10",
      title: "UTS Praktik: CRUD PHP & MySQL",
      mapel: "pweb",
      kelas: "xi-rpl-1",
      guru: "g2",
      deadline: "2026-12-03T12:00",
      status: "closed",
      progress: { total: 24, submitted: 20, graded: 18 },
      instructions: "Ujian praktik membuat aplikasi CRUD data siswa menggunakan PHP native dan MySQL. Durasi 120 menit.",
    },
  ];

  /* ---------- Materi per kelas ---------- */
  const materialsByClass = {
    "x-rpl-1": [
      {
        id: "m1",
        judul: "Dasar HTML modern",
        deskripsi: "Pelajari struktur HTML5, semantic elements, dan best practice untuk membuat halaman web yang Accessible.",
        tipe: "article",
        status: "published",
        urutan: 1,
        gambar: "https://picsum.photos/seed/html-modern/400/250",
        video_youtube: "https://www.youtube.com/embed/qQG1iyLu4es",
      },
      {
        id: "m2",
        judul: "CSS Flexbox & Grid",
        deskripsi: "Cara menyusun layout menggunakan Flexbox untuk satu dimensi dan Grid untuk layout dua dimensi penuh.",
        tipe: "article",
        status: "published",
        urutan: 2,
        gambar: "https://picsum.photos/seed/flexgrid/400/250",
        video_youtube: "https://www.youtube.com/embed/hO1sVySaukU",
      },
      {
        id: "m3",
        judul: "Pengantar JavaScript",
        deskripsi: "Variabel, tipe data, fungsi, dan DOM manipulation dasar untuk interaktivitas halaman web.",
        tipe: "article",
        status: "published",
        urutan: 3,
        gambar: "https://picsum.photos/seed/js-intro/400/250",
        video_youtube: "https://www.youtube.com/embed/vPJkgrPxEr0",
      },
      {
        id: "m4",
        judul: "Project: Landing Page",
        deskripsi: "Proyek akhir semester: bangun landing page lengkap dengan navigasi, hero section, dan footer.",
        tipe: "project",
        status: "draft",
        urutan: 4,
        gambar: "https://picsum.photos/seed/landing-page/400/250",
        video_youtube: "",
      },
    ],
    "x-rpl-2": [
      {
        id: "m5",
        judul: "Membangun Website dengan HTML5",
        deskripsi: "Tahapan awal pembuatan website: wireframing, semantic markup, dan struktur dasar.",
        tipe: "article",
        status: "published",
        urutan: 1,
        gambar: "https://picsum.photos/seed/website-html/400/250",
        video_youtube: "https://www.youtube.com/embed/_rpXopusD7Q",
      },
      {
        id: "m6",
        judul: "Styling dengan CSS Grid",
        deskripsi: "Membuat layout halaman web yang kompleks menggunakan CSS Grid system dan named areas.",
        tipe: "article",
        status: "published",
        urutan: 2,
        gambar: "https://picsum.photos/seed/css-grid/400/250",
        video_youtube: "https://www.youtube.com/embed/JG7VMFjS-qg",
      },
    ],
    "xi-rpl-1": [
      {
        id: "m7",
        judul: "Basis Data Relasional",
        deskripsi: "Konsep tabel, primary key, foreign key, dan normalisasi hingga bentuk 3NF untuk desain database.",
        tipe: "article",
        status: "published",
        urutan: 1,
        gambar: "https://picsum.photos/seed/db-rel/400/250",
        video_youtube: "https://www.youtube.com/embed/9G7v7afLJ_o",
      },
      {
        id: "m8",
        judul: "SQL Dasar untuk Pemula",
        deskripsi: "Perintah SELECT, INSERT, UPDATE, DELETE, dan klausa WHERE, ORDER BY, LIMIT.",
        tipe: "article",
        status: "published",
        urutan: 2,
        gambar: "https://picsum.photos/seed/sql-basic/400/250",
        video_youtube: "https://www.youtube.com/embed/RwayIQQi_xo",
      },
    ],
    "xi-tkj-1": [
      {
        id: "m9",
        judul: "Alat dan Perangkat Jaringan",
        deskripsi: "Pengenalan switch, router, access point, dan cara konfigurasi dasar pada CLI.",
        tipe: "article",
        status: "published",
        urutan: 1,
        gambar: "https://picsum.photos/seed/jaringan-alat/400/250",
        video_youtube: "https://www.youtube.com/embed/YB95XAqQLVY",
      },
      {
        id: "m10",
        judul: "Subnetting dan VLSM",
        deskripsi: "Cara menghitung subnet, mereservalkan alur IP, dan merancang alur jaringan yang efisien.",
        tipe: "article",
        status: "draft",
        urutan: 2,
        gambar: "https://picsum.photos/seed/subnetting/400/250",
        video_youtube: "https://www.youtube.com/embed/cJ3ngvk7N6Q",
      },
    ],
  };

  /* ---------- Guru ---------- */
  const teachers = [
    { id: "g1", name: "Ratna Dewi, S.Kom", nip: "197804122006042008", mapel: "Informatika", kelas: ["x-rpl-1", "x-rpl-2"] },
    { id: "g2", name: "Andi Pratama, S.Pd", nip: "198302172009021004", mapel: "Pemrograman Web", kelas: ["x-rpl-1", "x-rpl-2"] },
    { id: "g3", name: "Sinta Maharani, S.Kom", nip: "198711052012012009", mapel: "Informatika", kelas: ["xi-rpl-1"] },
    { id: "g4", name: "Hendra Gunawan, S.T", nip: "198009232006041012", mapel: "Jaringan Komputer", kelas: ["xi-tkj-1"] },
    { id: "g5", name: "Maya Kartika, S.Pd", nip: "199001302015032007", mapel: "Matematika", kelas: [] },
    { id: "g6", name: "Rizky Firmansyah, S.Kom", nip: "199205192017011003", mapel: "Informatika", kelas: [] },
    { id: "g7", name: "Lestari Wulandari, M.Pd", nip: "198512112010012015", mapel: "Informatika", kelas: ["xi-rpl-1"] },
    { id: "g8", name: "Dimas Saputra, S.Kom", nip: "199407082019031008", mapel: "Pemrograman Web", kelas: ["x-rpl-2"] },
  ];

  /* ---------- Notifikasi ---------- */
  const notifications = [
    { icon: "alert", tone: "orange", title: "3 tugas lewat tenggat belum dinilai", text: "X RPL 1 & XI TKJ 1", time: "09.40" },
    { icon: "trendUp", tone: "green", title: "Kelengkapan nilai naik 5%", text: "Dibandingkan minggu lalu", time: "Kemarin" },
    { icon: "plus", tone: "blue", title: "1 akun menunggu aktivasi", text: "Gilang permitra (X RPL 1)", time: "08.15" },
  ];

  window.SF_DATA = {
    version: VERSION,
    meta: {
      appName: "SIFORA",
      school: "SMK Negeri 1 Nusantara",
      academicYear: "2026/2027",
      semester: "Ganjil",
    },
    classes,
    studentsByClass,
    subjects,
    assignments,
    materialsByClass,
    teachers,
    notifications,
  };

})(window);