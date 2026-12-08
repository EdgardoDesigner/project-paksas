Menggunakan gaya tata letak berbasis **kartu metrik, grafik tren/distribusi, dan *progress bar*** sangat pas untuk **Super Admin** karena fungsi utamanya adalah memantau kondisi seluruh sistem secara cepat sebelum masuk ke detail data.

---

## 1. Struktur Tata Letak Kartu & Progres untuk Super Admin

Supaya halaman tidak terasa sesak, susun dari atas ke bawah sesuai tingkat prioritas pemantauan:

* **Baris Atas — Kartu Ringkasan (*KPI Cards*)**: 3–4 kartu angka utama (total murid aktif, total guru aktif, jumlah kelas/tugas aktif, serta persentase kelengkapan input nilai). Klik kartu untuk langsung menyaring data terkait.
* **Baris Tengah — Grafik Tren & Komposisi**: grafik garis untuk melihat aktivitas input nilai atau pengumpulan tugas dari waktu ke waktu, berdampingan dengan grafik batang/donat untuk proporsi status tugas (*Dinilai*, *Terkumpul*, *Belum Dikumpulkan*) atau distribusi nilai per kelas.
* **Baris Bawah — Kartu Progres & Daftar Aksi Cepat**: *progress bar* per kelas/mata pelajaran (misalnya *"Progres Input Nilai Kelas X-A: 82%"*) diiringi tabel ringkas tugas/pengguna yang butuh perhatian.

---

## 2. Fitur Runtut di Dalam Dashboard Super Admin

### A. Ringkasan & Progres Sistem (Halaman Utama)

* **Kartu Progres Kelas & Mapel**: menampilkan persentase materi terpublikasi, persentase tugas yang sudah dinilai guru, dan persentase pengumpulan tugas oleh murid.
* **Indikator Anomali / Perlu Tindak Lanjut**: menyorot kelas yang belum ada materinya, tugas yang sudah lewat *deadline* tapi banyak belum dinilai, atau akun yang baru dibuat.

### B. Manajemen Pengguna (Guru & Murid)

* **CRUD & Status Akun**: tambah, edit, aktifkan/nonaktifkan, dan *reset* akses akun guru maupun murid secara terpusat.
* **Penugasan Kelas & Mapel (*Assignment*)**: menghubungkan `Guru -> Kelas/Mapel` dan `Murid -> Kelas`. Ini menjadi fondasi hak akses supaya guru hanya melihat dan menginput nilai kelas yang memang diampunya.
* **Impor / Sinkronisasi Massal**: unggah data murid/guru per angkatan atau kelas agar tidak perlu input satu per satu saat tahun ajaran dimulai.

### C. Pemantauan & Pengeditan Seluruh Tugas Guru

* **Katalog Tugas Lintas Kelas**: melihat seluruh tugas yang dibuat guru lengkap dengan nama guru, kelas, *deadline*, jumlah pengumpulan murid, dan status publikasi.
* **Edit Terkontrol + Catatan Audit**: Super Admin bisa mengedit instruksi, tenggat waktu, atau status tugas bila ada koreksi kebijakan sekolah. Setiap perubahan wajib menyimpan *audit log* (`siapa`, `kapan`, `field apa yang berubah`) agar guru tahu perubahan tersebut.

### D. Pemantauan Data Siswa & Nilai

* **Tampilan Rekap & Filter Berlapis**: saring berdasarkan *Semester/Periode*, *Kelas*, *Mata Pelajaran*, atau *Guru* untuk melihat daftar siswa dan nilai per komponen.
* **Mode Aman & Ekspor Laporan**: sediakan tombol *Export* (CSV/Excel) untuk rekap sekolah. Untuk perubahan nilai, sebaiknya arahkan ke alur penilaian guru atau izinkan koreksi khusus dengan alasan perubahan dan catatan *audit log* agar nilai tidak berubah diam-diam.

---

## 3. Cara Mengintegrasikannya dengan Tampilan Guru & Murid

Agar ketiga tampilan saling terhubung tanpa tabrakan data, gunakan **satu sumber kebenaran (*single source of truth*)** di database dan *state* yang sinkron:

1. **Integrasi Manajemen User & Kelas → Tampilan Guru & Murid**
* Saat Super Admin menetapkan guru ke kelas tertentu dan mendaftarkan murid ke kelas tersebut, daftar kelas/murid di **dashboard Guru** otomatis muncul sesuai hak aksesnya.
* Saat Super Admin memasukkan murid ke kelas, materi dan tugas di kelas itu langsung tersedia di **dashboard Murid**.


2. **Integrasi Tugas & Edit Super Admin → Tampilan Guru & Murid**
* Tugas yang dibuat **Guru** langsung masuk ke tabel pengawasan **Super Admin** dan muncul di daftar tugas **Murid**.
* Jika **Super Admin** mengedit *deadline* atau judul tugas, tampilan **Guru** dan **Murid** membaca data terbaru yang sama, disertai penanda/catatan perubahan bila diperlukan.


3. **Integrasi Input Nilai Guru & Pengumpulan Murid → Kartu Progres Super Admin**
* Saat **Murid** mengumpulkan tugas, status pengumpulan berubah (`Terkumpul`) dan menggerakkan *progress* pengumpulan kelas.
* Saat **Guru** bolak-balik input atau revisi nilai, nilai tersimpan ke data penilaian murid sehingga **Murid** bisa melihat nilai/umpan baliknya, dan **kartu progres / rekap nilai Super Admin** ikut ter-update secara konsisten.



---