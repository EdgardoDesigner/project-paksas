
Buatkan antarmuka frontend (HTML, CSS, dan JavaScript native yang bersih dan terstruktur, serta mudah diadaptasi ke komponen web modern) untuk **Dashboard & Workspace Guru** pada website pembelajaran yang selaras dengan identitas visual SIFORA, namun dirancang khusus untuk kerja harian yang cepat, minim silau, dan nyaman dipakai bolak-balik menginput nilai.

### 1. Gaya Visual & Warna (Tenang, Terarah, Minim Silau)

- Gunakan fondasi warna terang bersih (#ffffff dan #f5f8fc) dengan kartu putih berborder tipis (#e2e8f0) dan bayangan lembut agar mata guru tidak cepat lelah saat melihat tabel angka, daftar siswa, atau deskripsi materi dalam waktu lama.
- Gunakan biru tua (#112a52 / #173768) untuk aksen brand/header dan biru cerah (#2563eb) sebagai warna aksi utama (tombol simpan, tambah data, fokus navigasi).
- Gunakan ungu (#7c3aed) sebagai aksen pendukung pada bagian penyusunan materi kaya konten (foto & video YouTube), hijau (#16a34a) untuk indikator status "Tersimpan" / "Published" / tuntas, oranye (#ea580c) untuk "Draft" / perlu dicek, dan merah (#dc2626) untuk error / terlambat.
- Hindari memenuhi area kerja utama dengan kartu berwarna mencolok; jaga area tabel nilai dan form materi tetap tenang, rapi, dan jelas hierarkinya.

### 2. Struktur Layout & Navigasi Utama Guru

- **Sidebar Kiri (Desktop) & Topbar / Drawer (Mobile)**:
  - Badge peran "GURU" dan **Pemilih Kelas Aktif** yang selalu mudah diakses (menampilkan nama kelas, mapel, dan jumlah siswa).
  - Menu navigasi utama:
    1. Ringkasan Kelas
    2. Input Nilai Cepat
    3. Daftar Siswa
    4. Materi (Judul, Deskripsi, Foto, Video YT)
    5. Tugas & Pengumpulan
- **Topbar Atas**:
  - Menampilkan judul halaman aktif, pemilih kelas cepat, tombol pintasan "+ Tambah Kelas", serta indikator status sinkronisasi/simpan.

### 3. Fitur & Alur Detail Tiap Menu di Tampilan Guru

1. **Fitur Tambah Kelas Sendiri (Bisa Dipicu dari Topbar / Menu Kelas / Ringkasan)**:

   - Buka modal/form "+ Tambah Kelas" berisi: Nama Kelas (contoh: X RPL 1), Mata Pelajaran (contoh: Informatika / Pemrograman Web), Tahun Ajaran/Semester, dan opsional Kode/Warna Kelas.
   - Saat disimpan, kelas baru langsung masuk ke daftar kelas guru dan otomatis bisa dipilih untuk mengelola siswa, materi, tugas, dan nilai.
2. **Halaman 1 — Ringkasan Kelas**:

   - Tampilkan kartu ringkasan singkat (Jumlah Siswa di Kelas, Materi Terbit, Tugas Aktif, dan Progres Nilai Terisi).
   - Sediakan tombol pintasan langsung ke **Input Nilai Cepat**, **+ Tambah Materi**, **+ Kelola Siswa**, dan **+ Buat Tugas**.
   - Tampilkan daftar kelas milik guru beserta tombol pindah kelas cepat dan status kelengkapan nilai tiap kelas.
3. **Halaman 2 — Input Nilai Cepat (Mode Bolak-Balik Gesit)**:

   - Pilih **Kelas**, **Mata Pelajaran**, dan **Komponen Penilaian** (misalnya: Tugas 1, Kuis, Praktik, UTS) atau mode tabel multi-komponen dengan rata-rata otomatis.
   - Tabel edit langsung: kolom Nama Siswa & identitas di kiri (tetap terlihat/sticky saat digeser), sel angka nilai yang bisa langsung diketik, dan dukungan navigasi keyboard (`Tab`, `Enter`, dan tombol panah) untuk berpindah antar-sel dengan cepat.
   - Validasi rentang nilai (misalnya 0–100): beri highlight peringatan di sel jika nilai tidak valid atau kosong saat disimpan.
   - Tampilkan status tiap perubahan (*Belum disimpan*, *Menyimpan...*, *Tersimpan*) serta tombol **Simpan Semua Perubahan** agar guru bisa bolak-balik mengedit nilai dengan aman dan pasti.
4. **Halaman 3 — Daftar Siswa di Kelas**:

   - Tampilkan daftar nama siswa di kelas terpilih beserta status (*Aktif* / *Nonaktif*) dan ringkasan nilai/status tugasnya.
   - **Tambah Satuan**: form ringkas untuk menambah nama siswa baru ke kelas (sertakan pencegahan nama/identitas ganda).
   - **Tambah Massal**: area tempel banyak nama sekaligus (satu nama per baris) agar guru cepat memasukkan daftar siswa baru.
   - **Edit & Ubah Status**: izinkan edit nama jika salah ketik dan ubah status siswa menjadi *Nonaktif* tanpa menghapus riwayat nilai yang sudah ada.
5. **Halaman 4 — Materi Kaya Konten (Judul, Deskripsi, Foto, Video YouTube)**:

   - Form & editor pembuatan/pengeditan materi yang memuat:
     * **Judul Materi** (wajib).
     * **Deskripsi Materi** (area teks/catatan penjelasan materi yang rapi dan mudah dibaca).
     * **Foto / Gambar**: upload file gambar (ilustrasi, diagram, foto papan/praktik) dengan pratinjau langsung serta opsi hapus/ganti foto.
     * **Video YouTube**: input URL YouTube (`youtube.com/watch?v=...`, `youtu.be/...`, atau `youtube.com/embed/...`) yang otomatis dikonversi menjadi preview/embed player video yang aman dan responsif.
     * **Lampiran Opsional**: boleh tetap menyertakan link tambahan atau catatan file/PDF bila dibutuhkan.
   - Pengaturan status **Draft** atau **Published**, urutan materi (naik/turun), serta tombol Edit, Preview tampilan murid, dan Hapus.
6. **Halaman 5 — Tugas & Pantau Pengumpulan**:

   - Form buat tugas baru: Judul Tugas, Instruksi, Tipe Pengumpulan (File / Link / Jawaban Teks), Tenggat Waktu (Deadline), dan Status (Aktif / Draft).
   - Tabel pemantauan pengumpulan per siswa (status *Terkumpul*, *Terlambat*, *Belum Kumpul*, waktu kumpul, dan tautan/catatan kumpul) dengan tombol aksi cepat untuk langsung masuk ke **Input Nilai Cepat** siswa terkait.

### 4. Data Dummy Realistis & Interaktivitas Lengkap

- Isi dengan data dummy Bahasa Indonesia yang realistis (beberapa kelas, daftar siswa, materi lengkap dengan judul, deskripsi, gambar/ilustrasi, dan contoh video YouTube, tugas, serta nilai).
- Pastikan semua interaksi (ganti kelas aktif, tambah kelas baru, tambah/edit/nonaktifkan siswa termasuk input massal, tambah/edit/publish materi dengan foto & embed video YouTube, buat tugas, serta ketik/edit/simpan nilai bolak-balik) benar-benar berfungsi di halaman agar mudah dites langsung.
