Untuk membangun website pembelajaran dengan **3 peran (Super Admin, Guru, Murid)**, **input nilai berulang**, **unggah materi PDF/link**, **pengumpulan tugas**, dan **dashboard kartu/progres Super Admin** di **Vercel**, berikut penjelasan *full stack* yang paling pas, rapi, dan selaras dengan target stack kamu.

---

## 1. Frontend & UI (Tampilan Super Admin, Guru, Murid)

* **Next.js (App Router) + React:**
* Memudahkan pemisahan rute per peran (misalnya `/admin`, `/guru`, `/murid`) dengan *layout* masing-masing agar navigasi tidak saling menumpuk.
* Menggabungkan *server rendering* untuk memuat data awal cepat dan komponen interaktif di *client* untuk tabel input nilai yang sering diedit.


* **TypeScript:**
* Menjaga tipe data untuk peran pengguna, nilai siswa, tugas, dan materi tetap konsisten sehingga *bug* salah tipe data bisa dicegah sejak saat *coding*.


* **Tailwind CSS + Komponen UI (misalnya shadcn/ui):**
* Mempercepat pembuatan *dashboard* kartu metrik, *progress bar*, form unggah materi/link, dan tabel rekap nilai yang responsif di laptop maupun HP murid.



---

## 2. Backend, Validasi & Autentikasi

* **Route Handlers / Server Actions di Next.js (atau Express.js terpisah):**
* Menangani logika bisnis seperti menyimpan/mengubah nilai murid, membuat materi/link, mengumpulkan tugas, serta pengeditan tugas oleh Super Admin.
* Menerapkan **Role-Based Access Control (RBAC)** di sisi server supaya endpoint input nilai hanya bisa diakses Guru kelas terkait, dan endpoint manajemen user/edit lintas tugas hanya bisa diakses Super Admin.


* **Zod:**
* Memvalidasi data sebelum diproses atau disimpan ke database—misalnya memastikan nilai angka berada di rentang 0–100, URL materi berformat `https://`, dan input wajib tidak kosong.


* **Sistem Sesi / Autentikasi:**
* Mengelola login pengguna dan menyimpan peran (`SUPER_ADMIN`, `TEACHER`, `STUDENT`) ke sesi/token yang aman agar tiap masuk sistem langsung diarahkan ke tampilan yang tepat.



---

## 3. Database & File Storage

* **PostgreSQL + Prisma:**
* **PostgreSQL** menyimpan data relasional yang saling terhubung (`users`, `classes`, `class_enrollments`, `teacher_assignments`, `materials`, `assignments`, `submissions`, `grades`, dan `audit_logs`), serta sangat andal untuk operasi *update* nilai berulang.
* **Prisma** mengelola skema tabel, migrasi database, dan *query* terstruktur dengan tipe data yang jelas.


* **Object Storage untuk File (PDF Materi & Tugas Murid):**
* File PDF materi atau tugas yang diunggah disimpan ke *storage* file terpisah, lalu URL dan metadata filenya disimpan ke PostgreSQL. Ini menjaga database tetap ringan dan menghindari masalah file hilang di lingkungan *serverless* Vercel.



---

## 4. Deployment & Alur Kerja Harian

* **Vercel (Frontend + API / Server Layer):**
* Terhubung langsung ke repositori Git untuk *build* dan *deploy* otomatis saat ada perubahan kode, dengan *environment variable* terpisah untuk koneksi database, *auth*, dan *storage*.


* **Alternatif Jika Memakai Laravel:**
* Jika ingin memakai **Laravel + PostgreSQL/MySQL**, gunakan **VPS atau server PHP persisten** untuk *backend*/aplikasi Laravel agar fitur *routing*, *middleware*, dan penyimpanan file berjalan normal tanpa kendala *runtime serverless*.