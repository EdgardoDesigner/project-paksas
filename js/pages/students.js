/* ============================================================
   SIFORA — Halaman 3: Daftar Siswa Guru
   ============================================================ */
(function (window) {
  "use strict";
  const U = window.SFUtils;
  const { esc } = U;
  const App = () => window.App;

  function filteredStudents() {
    const { classId, role, search, status } = App().state.students;
    const cls = classId !== "all" ? classId : null;
    const q = search.trim().toLowerCase();

    let list = App().classStudents(cls || undefined) || [];

    // Filter status
    if (status !== "all") {
      list = list.filter(s => s.status === status);
    }

    // Filter search
    if (q) {
      list = list.filter(s =>
        s.name.toLowerCase().includes(q) ||
        s.nis.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
      );
    }

    // Filter role (hanya untuk tabel, di sini peran selalu murid)
    // role filter di sidebar gabung dengan status

    // Sort: aktif dulu, lalu alfabetis
    const statusOrder = { aktif: 1, pending: 2, nonaktif: 3 };
    list.sort((a, b) => {
      const sa = statusOrder[a.status] ?? 99;
      const sb = statusOrder[b.status] ?? 99;
      if (sa !== sb) return sa - sb;
      return a.name.localeCompare(b.name, "id");
    });

    return list;
  }

  function render() {
    const clsId = App().state.students.classId;
    const students = filteredStudents();
    const classOptions = window.SF_DATA.classes
      .map((c) => `<option value="${c.id}" ${clsId === c.id ? "selected" : ""}>${esc(c.name)}</option>`)
      .join("");

    // Status options
    const statusOptions = [
      { value: "all", text: "Semua status" },
      { value: "aktif", text: "Aktif" },
      { value: "pending", text: "Menunggu Aktivasi" },
      { value: "nonaktif", text: "Nonaktif" },
    ]
      .map((o) => `<option value="${o.value}" ${App().state.students.status === o.value ? "selected" : ""}>${o.text}</option>`)
      .join("");

    // Toolbar stats
    const stats = students.length
      ? `<div class="stat-mini"><span class="stat-icon tone-blue-soft"><span data-icon="users"></span></span><div><strong>${students.length}</strong><span>terfilter</span></div></div>`
      : "";

    return `
      <section class="page-head">
        <div>
          <span class="head-kicker"><span data-icon="users"></span> Daftar Siswa</span>
          <h2>Kelola Data Siswa</h2>
          <p>Lihat, tambah, atau ubah status siswa di kelas terpilih.</p>
        </div>
        <div class="page-head-actions">
          <div class="quick-filters">
            <label class="select-field">
              <span data-icon="filter"></span>
              <select id="studentClassFilter" aria-label="Pilih kelas">
                <option value="all">Semua Kelas</option>
                ${classOptions}
              </select>
            </label>
            <label class="select-field">
              <span data-icon="filter"></span>
              <select id="studentStatusFilter" aria-label="Filter status">
                ${statusOptions}
              </select>
            </label>
            <div class="search-field">
              <span data-icon="search"></span>
              <input type="search" id="studentSearch" placeholder="Cari nama atau NIS..." aria-label="Cari siswa" />
              <button class="search-clear" data-action="clearStudentSearch" aria-label="Bersihkan pencarian"><span data-icon="close"></span></button>
            </div>
          </div>
          <div class="toolbar-right">
            <button class="btn btn-primary" data-action="addStudent">Tambah Siswa</button>
            <button class="btn btn-ghost btn-sm" data-action="importStudents">Impor Massal</button>
          </div>
        </div>
      </section>

      <div class="panel panel-pad">
        <div class="table-scroll">
          <table class="data-table" style="min-width: 100%;">
            <thead>
              <tr>
                <th>#</th>
                <th>Nama</th>
                <th>NIS</th>
                <th>Kelas</th>
                <th>Status</th>
                <th>Nilai Akhir</th>
                <th class="actions-col">Aksi</th>
              </tr>
            </thead>
            <tbody id="studentTable">
              ${students.length ? students.map((s, idx) => `
                <tr style="background: ${s.status === "aktif" ? "#f0fdf4" : s.status === "pending" ? "#fff7ed" : "#fef2f2"};">
                  <td style="padding: 8px 4px; font-weight: 700; color: var(--text);">${idx + 1}</td>
                  <td style="padding: 8px 4px;">
                    ${U.avatar(s, "sm")}
                    <div>
                      <strong>${esc(s.name)}</strong>
                      <span>NIS ${esc(s.nis)}</span>
                    </div>
                  </td>
                  <td style="padding: 8px 4px; font-size: 11px; color: var(--muted);">${App().className(s.classId)}</td>
                  <td style="padding: 8px 4px;">
                    ${statusBadge(s.status)}
                  </td>
                  <td style="padding: 8px 4px; font-variant-numeric: tabular-nums; color: var(--muted);">
                    ${s.progress !== undefined ? `${Math.round(s.progress * 10) / 10}` : "—"}
                  </td>
                  <td style="padding: 8px 4px;">
                    <div class="row-actions">
                      <button class="icon-btn" data-action="editStudent" title="Edit data siswa" aria-label="Edit ${esc(s.name)}"><span data-icon="edit"></span></button>
                      <button class="icon-btn ${s.status === "active" ? "danger" : ""}" data-action="toggleStatus" title="${s.status === "active" ? "Nonaktifkan" : "Aktifkan"} ${esc(s.name)}" aria-label="${s.status === "active" ? "Nonaktifkan" : "Aktifkan"} ${esc(s.name)}"><span data-icon="power"></span></button>
                    </div>
                  </td>
                </tr>`).join("") : `<tr><td colspan="7" class="table-empty">${UI.emptyState("search", "Siswa tidak ditemukan", "Ubah filter kelas, status, atau kata kunci pencarian.")}</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  function mount(root) {
    // Event: change kelas filter
    root.addEventListener("change", (e) => {
      if (e.target.id === "studentClassFilter") {
        App().state.students.classId = e.target.value;
        App().renderPage();
      }
      if (e.target.id === "studentStatusFilter") {
        App().state.students.status = e.target.value;
        App().renderPage();
      }
    });

    // Event: search
    root.addEventListener("input", (e) => {
      if (e.target.id !== "studentSearch") return;
      App().state.students.search = e.target.value;
      const input = root.querySelector("#studentSearch");
      if (input) input.closest(".search-field")?.classList.toggle("has-value", Boolean(e.target.value));
      App().renderPage();
    });

    // Event: toggle status
    root.addEventListener("click", (e) => {
      const actionBtn = e.target.closest("[data-action]");
      if (!actionBtn) return;
      const action = actionBtn.dataset.action;
      const row = e.target.closest("tr");
      const id = row?.dataset?.studentId;

      if (action === "toggleStatus" && id) {
        const student = App().classStudents(App().state.students.classId || "all").find(s => s.id === id);
        if (!student) return;

        const activating = student.status !== "active";
        UI.confirm({
          title: activating ? "Aktifkan akun siswa?" : "Nonaktifkan akun siswa?",
          message: activating
            ? `<strong>${esc(student.name)}</strong> akan dapat kembali mengakses SIFORA sesuai perannya.`
            : `<strong>${esc(student.name)}</strong> tidak akan dapat masuk ke SIFORA. Data nilai dan riwayat belajarnya tetap tersimpan.`,
          confirmText: activating ? "Aktifkan akun" : "Nonaktifkan akun",
          tone: activating ? "primary" : "danger",
          icon: activating ? "checkCircle" : "power",
          onConfirm: () => {
            student.status = activating ? "active" : "inactive";
            App().addLog({
              action: "ubah_user",
              summary: `${activating ? "Mengaktifkan" : "Menonaktifkan"} akun ${student.name} (${student.role || "Murid"}) kelas ${App().className(student.classId)}.`,
            });
            UI.toast(`${student.name} ${activating ? "diaktifkan" : "dinonaktifkan"}.`, { title: "Status diperbarui", type: activating ? "success" : "info" });
            App().renderPage();
          },
        });
      }

      if (action === "addStudent") {
        App.navigate("add-student");
      }

      if (action === "importStudents") {
        UI.confirm({
          title: "Impor massal siswa?",
          message: "Anda dapat menyalin banyak nama sekaligus (satu nama per baris). Sistem akan mencegah duplikasi NIS/email.",
          confirmText: "Mulai impor",
          tone: "primary",
          onConfirm: () => {
            const text = prompt("Tempelkan daftar nama siswa (satu per baris):");
            if (!text) return;
            const lines = text.split("\n").map(l => l.trim()).filter(l => l);
            let added = 0, skipped = 0;
            lines.forEach((name, i) => {
              // Cek duplikasi
              const exists = App().classStudents(App().state.students.classId || "all").find(s => s.name === name || s.nis === `2425${String(9000 + i).slice(-4)}`);
              if (exists) {
                skipped++;
              } else {
                const nis = `2425${String(9000 + i).slice(-4)}`;
                App().classStudents(App().state.students.classId || "all").push({
                  id: U.uid("stu"),
                  name,
                  nis,
                  classId: App().state.students.classId || "all",
                  status: "active",
                  progress: 0,
                });
                added++;
              }
            });
            UI.toast(`${added} siswa berhasil ditambahkan, ${skipped} dilewati (duplikat).`, { title: "Impor selesai", type: "info" });
            App().renderPage();
          },
        });
      }
    });

    // Event: clear search
    root.addEventListener("click", (e) => {
      if (e.target.dataset.action === "clearStudentSearch") {
        const input = root.querySelector("#studentSearch");
        if (input) {
          input.value = "";
          input.classList.remove("has-value");
          input.focus();
        }
        App().state.students.search = "";
        App().renderPage();
      }
    });
  }

  window.Pages = window.Pages || {};
  window.Pages.students = { render, mount };
})(window);