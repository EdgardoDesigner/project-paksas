Rancangan hak aksesmu sudah punya alur inti yang jelas. Supaya sistem ini makin matang, aman, dan nyaman dipakai sehari-hari, kita bisa memperkaya tiap poin dengan fitur pendukung yang menjaga konsistensi data antarperan.

---

## 1. Guru

* **Input nilai siswa**
* **Mode input cepat (tabel/grid):** edit nilai langsung per baris murid dengan validasi rentang angka (misalnya 0–100) dan indikator status tersimpan agar tidak ragu saat bolak-balik mengubah nilai.
* **Komponen penilaian terstruktur:** pisahkan nilai per jenis (tugas, kuis, UTS, praktik) serta beri catatan/umpan balik singkat per murid jika diperlukan.
* **Rekap & histori ubah:** tampilkan rata-rata kelas/murid secara otomatis dan catat siapa/kapan nilai diubah untuk mencegah salah input.


* **Input nama siswa**
* **Tambah/masukkan ke kelas dengan aman:** jika guru menambah murid baru, sistem sebaiknya cek dulu apakah nama/NIS/email sudah terdaftar agar tidak terjadi duplikasi akun.
* **Impor massal (CSV/Excel):** sediakan fitur tempel/unggah daftar nama siswa untuk satu kelas supaya guru tidak mengetik satu per satu di awal semester.
* **Atur status keaktifan di kelas:** tandai murid aktif, pindah kelas, atau tidak aktif tanpa menghapus histori nilainya.


* **Input materi PDF dll.**
* **Draft & jadwal rilis:** simpan materi sebagai *draft* dulu sebelum dipublikasikan ke murid.
* **Pratinjau & metadata:** tampilkan judul, deskripsi singkat, tipe file (PDF, dokumen, slide), dan opsi baca langsung di browser atau unduh.
* **Pengurutan bab/topik:** susun urutan materi per pertemuan/topik agar alur belajar murid runtut.


* **Input link**
* **Label & konteks link:** beri judul dan keterangan tujuan tautan (misalnya *Video Penjelasan*, *Latihan Eksternal*, *Referensi Bacaan*) alih-alih sekadar URL mentah.
* **Validasi URL:** pastikan format tautan valid (`https://`) dan tandai tautan eksternal agar murid tahu akan membuka tab baru.



---

## 2. Murid

* **Mengerjakan tugas**
* **Ringkasan instruksi & tenggat:** tampilkan instruksi tugas, rubrik/kriteria singkat, sisa waktu (*deadline*), dan status pengerjaan (`Belum dikerjakan`, `Draft`, `Terkumpul`, `Dinilai`).
* **Simpan draf jawaban:** jika ada soal/isian teks di web, simpan draf otomatis/manual agar jawaban tidak hilang saat koneksi terputus.


* **Mengumpulkan tugas**
* **Multi-format pengumpulan:** dukung unggah file (PDF, gambar, dokumen) maupun pengumpulan tautan (misalnya dokumen/proyek daring) sesuai jenis tugas.
* **Konfirmasi & revisi sebelum batas waktu:** tampilkan bukti waktu pengumpulan dan izinkan kirim ulang (atau batasi sesuai aturan guru) selama *deadline* belum lewat.


* **Melihat materi**
* **Tampilan fokus & terstruktur:** kelompokkan materi per topik/pertemuan dengan penanda materi yang sudah dibuka/dibaca murid.
* **Akses cepat file & link:** tampilkan pratinjau/unduhan PDF dan daftar link belajar dalam satu halaman materi yang rapi.


* **Melihat daftar nilai**
* **Rincian per komponen & status:** tampilkan nilai per tugas/ulangan/ujian beserta bobot atau catatan guru, bukan hanya angka tunggal.
* **Ringkasan capaian:** tampilkan nilai rata-rata per mata pelajaran dan indikator jika ada tugas yang belum dinilai atau belum dikumpulkan.



---

## 3. Super Admin

* **Manajemen pengguna murid dan guru**
* **Kontrol peran & status akun:** buat/edit/nonaktifkan akun guru dan murid, atur *reset password*, serta tetapkan penugasan guru ke kelas/mata pelajaran tertentu.
* **Pencegahan duplikasi & audit:** cegah akun ganda dan pantau aktivitas penting (seperti perubahan peran atau penghapusan data).


* **Melihat data nama siswa dan nilai**
* **Filter lintas kelas & periode:** saring data berdasarkan angkatan/kelas, mata pelajaran, guru pengampu, atau semester/tahun ajaran.
* **Ekspor & mode baca aman:** sediakan fitur ekspor rekap (CSV/Excel) untuk laporan sekolah dan batasi perubahan nilai langsung agar tidak menabrak alur penilaian guru tanpa jejak.


* **Melihat seluruh tugas yang diberikan guru dan bisa mengedit**
* **Pantauan terpusat:** lihat semua tugas beserta kelas, guru pembuat, tenggat waktu, dan status publikasi dalam satu panel kendali.
* **Edit terkontrol dengan catatan:** saat Super Admin mengedit instruksi, tenggat, atau status tugas guru, simpan *audit log* perubahan dan beri notifikasi/keterangan agar guru tetap sinkron.