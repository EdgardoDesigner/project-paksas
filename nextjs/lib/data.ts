// Data dummy SINBAR untuk Next.js
// Diberikan berdasarkan js/data.asli

export const classes = [
  { id: "x-rpl-1", name: "X RPL 1", mapel: "Informatika", pelajar: 27 },
  { id: "x-rpl-2", name: "X RPL 2", mapel: "Pemrograman Web", pelajar: 22 },
  { id: "xi-rpl-1", name: "XI RPL 1", mapel: "Informatika", pelajar: 24 },
  { id: "xi-tkj-1", name: "XI TKJ 1", mapel: "Jaringan Komputer", pelajar: 18 },
];

export const studentsByClass = {
  x_rpl_1: [
    { id: "s1", nis: "24250101", name: "Aditya Nugraha", status: "aktif" },
    { id: "s2", nis: "24250102", name: "Citria Ayu Lestari", status: "aktif" },
    { id: "s3", nis: "24250103", name: "Fajar Ramadhan", status: "aktif" },
    { id: "s4", nis: "24250104", name: "Nabila Putri Zahra", status: "aktif" },
    { id: "s5", nis: "24250105", name: "Raka Pratama", status: "aktif" },
    { id: "s6", nis: "24250106", name: "Wahyu Setiaji", status: "aktif" },
    { id: "s7", nis: "24250107", name: "Gilang permitra", status: "pending" },
    { id: "s8", nis: "24250108", name: "Muhammad Farhan", status: "nonaktif" },
  ],
  x_rpl_2: [
    { id: "s9", nis: "24250201", name: "Aldi Firmansyah", status: "aktif" },
    { id: "s10", nis: "24250202", name: "Dinda Ayu Safitri", status: "aktif" },
    { id: "s11", nis: "24250203", name: "Galih Permana", status: "aktif" },
    { id: "s12", nis: "24250204", name: "Salsabila Rahma", status: "aktif" },
    { id: "s13", nis: "24250205", name: "Yoga Pratama", status: "aktif" },
  ],
  xi_rpl_1: [
    { id: "s14", nis: "24250301", name: "Bagas Saputra", status: "aktif" },
    { id: "s15", nis: "24250302", name: "Intan Permatasari", status: "aktif" },
    { id: "s16", nis: "24250303", name: "Muhammad Fauzan Akbar", status: "aktif" },
    { id: "s17", nis: "24250304", name: "Rani Oktaviani", status: "aktif" },
    { id: "s18", nis: "24250305", name: "Taufik Hidayat", status: "aktif" },
  ],
  xi_tkj_1: [
    { id: "s19", nis: "24250401", name: "Agus Setiawan", status: "aktif" },
    { id: "s20", nis: "24250402", name: "Dewi Anggraini", status: "aktif" },
    { id: "s21", nis: "24250403", name: "Fikri Maulana", status: "aktif" },
    { id: "s22", nis: "24250404", name: "Putri Wulandari", status: "aktif" },
    { id: "s23", nis: "24250405", name: "Rio Febrian", status: "pending" },
  ],
};

export const subjects = [
  { id: "inf", name: "Informatika" },
  { id: "pweb", name: "Pemrograman Web" },
  { id: "mtk", name: "Matematika" },
  { id: "jarkom", name: "Jaringan Komputer" },
];

export const assignments = [
  {
    id: "a1",
    title: "Membuat Landing Page Responsif",
    mapel: "pweb",
    kelas: "x-rpl-1",
    guru: "g1",
    deadline: "2026-12-08T23:59",
    status: "published",
    progress: { total: 27, submitted: 20, graded: 12 },
    instructions: "Buat landing page produk lokal menggunakan HTML, CSS, dan Flexbox/Grid.",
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
    instructions: "Kerjakan 10 soal perulangan (for/while) pada lembar kerja digital.",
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
    instructions: "Rancang ERD untuk sistem peminjaman perpustakaan sekolah.",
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
    instructions: "Lakukan konfigurasi VLAN 10 (Guru) dan VLAN 20 (Siswa).",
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
    instructions: "Kerjakan 15 soal persamaan kuadrat secara mandiri.",
  },
];

export const materialsByClass = {
  x_rpl_1: [
    {
      id: "m1",
      judul: "Dasar HTML modern",
      deskripsi: "Pelajari struktur HTML5, semantic elements, dan best practice.",
      tipe: "article",
      status: "published",
      urutan: 1,
      gambar: "https://picsum.photos/seed/html-modern/400/250",
      video_youtube: "https://www.youtube.com/embed/qQG1iyLu4es",
    },
  ],
  x_rpl_2: [
    {
      id: "m5",
      judul: "Membangun Website dengan HTML5",
      deskripsi: "Tahapan awal pembuatan website: wireframing, semantic markup.",
      tipe: "article",
      status: "published",
      urutan: 1,
      gambar: "https://picsum.photos/seed/website-html/400/250",
      video_youtube: "https://www.youtube.com/embed/_rpXopusD7Q",
    },
  ],
  xi_rpl_1: [
    {
      id: "m7",
      judul: "Basis Data Relasional",
      deskripsi: "Konsep tabel, primary key, foreign key, dan normalisasi hingga 3NF.",
      tipe: "article",
      status: "published",
      urutan: 1,
      gambar: "https://picsum.photos/seed/db-rel/400/250",
      video_youtube: "https://www.youtube.com/embed/9G7v7afLJ_o",
    },
  ],
  xi_tkj_1: [
    {
      id: "m9",
      judul: "Alat dan Perangkat Jaringan",
      deskripsi: "Pengenalan switch, router, access point, dan konfigurasi dasar.",
      tipe: "article",
      status: "published",
      urutan: 1,
      gambar: "https://picsum.photos/seed/jaringan-alat/400/250",
      video_youtube: "https://www.youtube.com/embed/YB95XAqQLVY",
    },
  ],
};

export const teachers = [
  { id: "g1", name: "Ratna Dewi, S.Kom", nip: "197804122006042008", mapel: "Informatika", kelas: ["x-rpl-1", "x-rpl-2"] },
  { id: "g2", name: "Andi Pratama, S.Pd", nip: "198302172009021004", mapel: "Pemrograman Web", kelas: ["x-rpl-1", "x-rpl-2"] },
  { id: "g3", name: "Sinta Maharani, S.Kom", nip: "198711052012012009", mapel: "Informatika", kelas: ["xi-rpl-1"] },
  { id: "g4", name: "Hendra Gunawan, S.T", nip: "198009232006041012", mapel: "Jaringan Komputer", kelas: ["xi-tkj-1"] },
];