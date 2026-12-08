# SIFORA — Super Admin Panel

Antarmuka **Super Admin** untuk platform pembelajaran SIFORA. Dibangun dengan **HTML, CSS, dan JavaScript native** tanpa framework dan tanpa dependensi build, sehingga mudah dibuka, diuji, lalu diadaptasi menjadi komponen Next.js/React.

> Fokus tahap ini: tampilan dan interaksi Super Admin. Halaman Guru dan Murid belum termasuk.

---

## Cara menjalankan

Buka `index.html` langsung, atau jalankan server statis agar penyimpanan lokal dan unduhan CSV bekerja optimal:

```bash
cd project_paksas
python3 -m http.server 8080
# buka http://localhost:8080
```

Tidak perlu `npm install` maupun proses build.

---

## Struktur berkas

```
index.html                # Kerangka aplikasi: sidebar, topbar, konten, root modal & toast
css/
  styles.css              # Design token, layout, komponen, halaman, responsif
js/
  utils.js                # Helper format tanggal/angka, CSV, parsing, perhitungan nilai
  icons.js                # Pustaka ikon SVG inline
  data.js                 # Data dummy realistis (single source of truth awal)
  ui.js                   # Toast, modal, drawer, konfirmasi, badge, progress bar
  pages/
    dashboard.js          # Halaman 1 — Ringkasan & Progres
    users.js              # Halaman 2 — Manajemen Pengguna
    grades.js             # Halaman 3 — Data Siswa & Nilai
    assignments.js        # Halaman 4 — Seluruh Tugas Guru
    audit.js              # Halaman 5 — Log Aktivitas / Audit
  app.js                  # State, routing hash, filter global, audit logger, inisialisasi
```

Urutan pemuatan skrip diatur di `index.html`: `utils → icons → data → ui → pages → app`.

---

## Halaman & interaksi yang berfungsi

### 1. Ringkasan & Progres
- 4 kartu KPI yang **dapat diklik** dan langsung mengarah ke daftar terkait (murid, guru, tugas, nilai).
- Grafik tren SVG interaktif: pengumpulan tugas vs input nilai; toggle **8 Minggu / 6 Bulan**; tooltip saat hover.
- Donat komposisi status tugas (Dinilai, Terkumpul, Belum Dikumpulkan) + rata-rata nilai per kelas.
- Progres per kelas & mapel (materi terbit, pengumpulan tugas, kelengkapan nilai) dengan progress bar berwarna.
- Daftar **Perlu Tindak Lanjut** yang diturunkan dari state: tugas lewat tenggat belum dinilai, akun menunggu aktivasi, nilai rendah.
- Ekspor ringkasan ke CSV (mencatat audit log).

### 2. Manajemen Pengguna
- Tab peran (Semua/Guru/Murid) dengan jumlah, pencarian nama/email/NIS/NIP, filter status.
- **Tambah/Edit pengguna** melalui modal; validasi email duplikat; kelas wajib untuk murid.
- **Penugasan kelas & mapel**: guru memilih kombinasi kelas-mapel (konflik dengan guru lain dinonaktifkan), murid dipindahkan antar kelas.
- Reset akses (konfirmasi), aktif/nonaktifkan akun, ekspor CSV.
- **Impor CSV** berfungsi: unduh template, tarik-lepas berkas, pratinjau baris valid/tidak, deteksi duplikat, impor massal.
- Menambah/memindahkan murid otomatis menyinkronkan `total` siswa pada tugas kelas tersebut.

### 3. Data Siswa & Nilai
- Filter berlapis: kelas, mata pelajaran, guru pengampu, dan pencarian nama/NIS.
- Statistik cepat: rata-rata kelas, nilai tertinggi, siswa tuntas, belum tuntas/kelengkapan komponen.
- Tabel komponen nilai (Tugas, Kuis, UTS, Praktik), nilai akhir berbobot, dan status KKM.
- **Detail nilai** dalam modal + **Koreksi Nilai (Audit)** dengan alasan wajib dan checklist konfirmasi.
- Koreksi langsung memperbarui tabel, rekap, dashboard, dan audit log.
- Ekspor rekap nilai sesuai filter aktif.

### 4. Seluruh Tugas Guru
- Ringkasan status, filter tab (Published/Draft/Ditutup), pencarian, filter guru, serta filter kelas global.
- Progress pengumpulan per tugas (mis. `5/6 siswa`) beserta jumlah yang sudah dinilai.
- **Edit Tugas** dalam drawer: judul, instruksi, tenggat, status, dan **catatan perubahan wajib**.
- Perubahan menghasilkan entri audit berisi field yang berubah dan alasan/catatan.
- Ekspor katalog tugas ke CSV.

### 5. Log Aktivitas / Audit
- Statistik entri audit, filter jenis aksi, rentang waktu (hari ini/7 hari/30 hari), dan pencarian.
- Tabel aktor, peran, jenis aksi, target, waktu, dan ringkasan perubahan.
- Modal detail entri dan kebijakan audit.
- Ekspor log ke CSV.

---

## State, penyimpanan, dan audit

- Semua data awal berada di `window.SF_DATA` (`js/data.js`).
- `App.state` di `js/app.js` menyimpan `users`, `assignments`, `grades`, `logs`, filter, dan state UI.
- Perubahan disimpan ke `localStorage` (`sifora-superadmin-v1`) sehingga bertahan saat halaman dimuat ulang.
- **Reset data demo**: klik profil di kanan atas → *Reset data demo*.
- Setiap aksi penting memanggil `App.addLog({ action, summary, target })` dan langsung muncul di halaman Audit beserta halaman terkait.
- Nilai akhir dihitung berbobot: **Tugas 30% · Kuis 20% · UTS 25% · Praktik 25%** (komponen kosong diabaikan dari pembagi).

Format entri audit:

```js
{
  id, at, actor, role,
  action: "edit_tugas" | "koreksi_nilai" | "ubah_user" | "tambah_user" |
          "impor_user" | "reset_akses" | "login" | "ekspor_data",
  summary, target
}
```

---

## Panduan adopsi ke Next.js / React

Struktur sengaja dipisah per halaman agar mudah dipetakan menjadi komponen:

| Berkas native | Komponen yang disarankan |
| --- | --- |
| `index.html` sidebar/topbar | `app/admin/layout.tsx`, `AdminSidebar`, `AdminTopbar` |
| `pages/dashboard.js` | `app/admin/page.tsx` + `KpiCards`, `TrendChart`, `TaskDonut`, `ClassProgress`, `FollowUpList` |
| `pages/users.js` | `app/admin/pengguna/page.tsx` + `UserTable`, `UserFormModal`, `AssignmentModal`, `ImportCsvModal` |
| `pages/grades.js` | `app/admin/nilai/page.tsx` + `GradeFilters`, `GradeTable`, `GradeDetailModal`, `GradeCorrectionModal` |
| `pages/assignments.js` | `app/admin/tugas/page.tsx` + `TaskTable`, `TaskEditDrawer` |
| `pages/audit.js` | `app/admin/audit/page.tsx` + `AuditTable`, `AuditDetailModal` |

Langkah integrasi yang disarankan:

1. **Ganti `SF_DATA` dengan data server** (Prisma/PostgreSQL): `users`, `classes`, `class_enrollments`, `teacher_assignments`, `subjects`, `materials`, `assignments`, `submissions`, `grades`, `audit_logs`.
2. **Pindahkan validasi ke Zod** di server action/route handler: email unik, nilai 0–100, kelas wajib untuk murid, alasan koreksi wajib.
3. **Terapkan RBAC** (`SUPER_ADMIN`, `TEACHER`, `STUDENT`) di server, bukan hanya menyembunyikan UI.
4. **Audit log append-only** di server: simpan `actor_id`, `action`, `target`, `before`, `after`, `reason`, `created_at`, dan alamat IP/perangkat.
5. **Satu sumber kebenaran**: perubahan Super Admin pada tugas atau nilai harus memakai endpoint yang sama dengan yang dibaca dashboard Guru/Murid, lalu memicu revalidasi cache.
6. **Ekspor** sebaiknya dipindah ke endpoint server (streaming CSV/Excel) untuk data besar.
7. **Impor massal** diproses di server dengan laporan baris berhasil/gagal dan transaksi database.

---

## Token visual utama

| Token | Nilai | Penggunaan |
| --- | --- | --- |
| Navy | `#112a52` / `#173768` | Sidebar, brand, badge admin |
| Blue | `#2563eb` | Aksi utama, seri pengumpulan |
| Violet | `#7c3aed` | Seri input nilai, peran guru |
| Green | `#16a34a` | Status selesai/tuntas |
| Orange | `#ea580c` | Peringatan, tenggat |
| Pink | `#db2777` | Risiko/nilai rendah |
| Background | `#f5f8fc` | Latar halaman |
| Border | `#e2e8f0` | Garis kartu/tabel |
| Radius | `12–18px` | Kartu, modal, tombol |

Tipografi: **Plus Jakarta Sans** (dengan fallback sistem), angka statistik memakai `tabular-nums`.

---

## Catatan demo

- Seluruh nama, NIS/NIP, email, nilai, dan tugas adalah data fiktif.
- Aksi destruktif (nonaktifkan akun, reset akses, reset demo) memakai modal konfirmasi.
- Unduhan CSV dibuat di sisi klien; impor CSV juga diproses di klien untuk keperluan demo.
- Perubahan tersimpan di peramban. Gunakan menu profil → **Reset data demo** untuk kembali ke kondisi awal.
