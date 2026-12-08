/* ============================================================
   SIFORA — Halaman Tambah Kelas Guru
   ============================================================ */
(function (window) {
  "use strict";
  const U = window.SFUtils;
  const { esc } = U;

  function render() {
    const classes = window.SF_DATA.classes;
    const subjects = window.SF_DATA.subjects;

    return `
      <section class="page-head">
        <div>
          <span class="head-kicker"><span data-icon="plus"></span> Tambah Kelas Baru</span>
          <h2>Buat Kelas Baru</h2>
          <p>Isi data kelas untuk mulai mengelola siswa, materi, dan tugas.</p>
        </div>
      </section>

      <div class="panel panel-pad">
        <form id="classForm" novalidate>
          <div class="form-grid">
            <div class="form-field">
              <label for="newClassName">Nama Kelas <span class="req">*</span></label>
              <input class="input" id="newClassName" name="name" placeholder="Contoh: X RPL 1" required />
            </div>
            <div class="form-field">
              <label for="newClassMapel">Mata Pelajaran <span class="req">*</span></label>
              <select class="select" id="newClassMapel" name="mapel" required>
                <option value="">Pilih mapel</option>
                ${subjects.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("")}
              </select>
            </div>
            <div class="form-field">
              <label for="newClassTahun">Tahun Ajaran/Semester</label>
              <input class="input" id="newClassTahun" name="tahun" placeholder="2026/2027 - Ganjil" />
            </div>
            <div class="form-field">
              <label for="newClassWarna">Warna Kelas (opsional)</label>
              <input class="input" id="newClassWarna" name="warna" placeholder="#1e40af" />
            </div>
          </div>
          <div class="form-note section-gap">
            ${I("info", 16)}<span>Kelas baru akan muncul langsung di daftar kelas dan bisa digunakan untuk mengelola siswa, materi, dan tugas.</span>
          </div>
        </form>
      </div>`;
  }

  function mount(root) {
    const form = root.querySelector("#classForm");
    if (!form) return;

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = $("#newClassName").value.trim();
      const mapel = $("#newClassMapel").value;
      const tahun = $("#newClassTahun").value.trim() || "2026/2027";
      const warna = $("#newClassWarna").value.trim() || "";

      if (!name || !mapel) {
        UI.toast("Nama kelas dan mata pelajaran wajib diisi.", { title: "Data belum lengkap", type: "warn" });
        return;
      }

      // Tambah ke data sementara (client-side)
      const newClass = {
        id: `x-rpl-${Math.floor(Math.random() * 99 + 1)}`,
        name,
        mapel,
        pelajar: 0,
        warna,
      };

      window.SF_DATA.classes.push(newClass);
      window.SF_DATA.studentsByClass[newClass.id] = [];

      UI.toast(`Kelas "${esc(name)}" berhasil dibuat!`, { title: "Kelas ditambahkan", type: "success" });

      // Tutup modal dan kembali ke dashboard
      const modal = root.closest(".overlay");
      if (modal) {
        modal.querySelector(".overlay-close").click();
      }
      App.navigate("dashboard");
    });
  }

  window.Pages = window.Pages || {};
  window.Pages.addclass = { render, mount };
})(window);