/* ============================================================
   SIFORA — Halaman 5: Tugas & Pantau Pengumpulan
   ============================================================ */
(function (window) {
  "use strict";
  const U = window.SFUtils;
  const { esc } = U;
  const App = () => window.App;
  const STATUS_LABEL = { published: "Published", draft: "Draft", closed: "Ditutup" };

  function getTasks(classId) {
    return App().state.tasks.filter((t) => classId === "all" || t.kelas === classId);
  }

  function render() {
    const clsId = App().state.tasks.classId;
    const tasks = getTasks(clsId);
    const statusOptions = [
      { value: "all", text: "Semua status" },
      { value: "published", text: "Published" },
      { value: "draft", text: "Draft" },
      { value: "closed", text: "Ditutup" },
    ]
      .map((o) => `<option value="${o.value}" ${App().state.tasks.status === o.value ? "selected" : ""}>${o.text}</option>`)
      .join("");

    const classOptions = window.SF_DATA.classes
      .map((c) => `<option value="${c.id}" ${clsId === c.id ? "selected" : ""}>${esc(c.name)}</option>`)
      .join("");

    // Build task rows
    const rows = tasks.map((t, i) => {
      const deadline = new Date(t.deadline);
      const days = Math.round((deadline - new Date()) / 86400000);
      let deadlineHtml = "";
      let statusCls = "";

      if (t.status === "closed") {
        deadlineHtml = `<div class="deadline"><strong>${U.fmtDate(deadline)}</strong><span>Tugas ditutup</span></div>`;
        statusCls = "is-overdue";
      } else if (days < 0) {
        deadlineHtml = `<div class="deadline ${statusCls = "is-overdue}"><strong>${U.fmtDate(deadline)}</strong><span>Lewat ${Math.abs(days)} hari</span></div>`;
      } else if (days === 0) {
        deadlineHtml = `<div class="deadline is-soon"><strong>Hari ini</strong><span>${U.fmtTime(deadline)} WIB</span></div>`;
      } else if (days <= 3) {
        deadlineHtml = `<div class="deadline is-soon"><strong>Dalam ${days} hari</strong><span>${U.fmtTime(deadline)} WIB</span></div>`;
      } else {
        deadlineHtml = `<div class="deadline"><strong>${U.fmtDate(deadline)}</strong><span>${U.fmtTime(deadline)} WIB · Dalam ${days} hari</span></div>`;
      }

      const progressPct = t.progress.total ? Math.round(t.progress.submitted / t.progress.total * 100) : 0;

      return `
      <tr style="background: #fff; border-bottom: 1px solid #eef2f7;">
        <td style="padding: 8px 4px; font-weight: 700; color: var(--text);">${i + 1}</td>
        <td style="padding: 8px 4px;">
          <strong>${esc(t.title)}</strong>
          <span style="font-size: 11px; color: var(--muted);">Dibuat ${U.fmtDate(t.createdAt)}</span>
        </td>
        <td style="padding: 8px 4px;">
          <strong>${App().className(t.kelas)}</strong><br>
          <span style="font-size: 10px; color: var(--muted);">${App().subjectName(t.mapel)}</span>
        </td>
        <td style="padding: 8px 4px; font-size: 11px; color: var(--muted);">${U.fmtTime(deadline)} WIB</td>
        <td style="padding: 8px 4px; min-width: 120px;">
          <div class="task-progress-cell">
            <div class="task-progress-meta"><strong>${t.progress.submitted}/${t.progress.total} siswa</strong><span>${progressPct}%</span></div>
            ${progress(progressPct, progressPct >= 80 ? "green" : progressPct >= 50 ? "blue" : "orange", { thin: true })}
            <div class="task-progress-meta" style="margin:4px 0 0;"><span>${t.progress.graded} sudah dinilai</span></div>
          </div>
        </td>
        <td style="padding: 8px 4px;">
          <span class="badge ${t.status === "published" ? "badge-green" : t.status === "draft" ? "badge-orange" : "badge-navy"} soft">${STATUS_LABEL[t.status]}</span>
        </td>
        <td style="padding: 8px 4px; text-align: right;">
          <button class="icon-btn btn-sm" data-action="openQuickGrades" title="Input nilai siswa terkait" aria-label="Input nilai ${esc(t.title)}"><span data-icon="calculator"></span></button>
          <button class="icon-btn btn-sm danger" data-action="detailTask" title="Lihat detail" aria-label="Detail tugas ${esc(t.title)}"><span data-icon="eye"></span></button>
        </td>
      </tr>`;
    });

    const empty = `<tr><td colspan="8" class="table-empty">${UI.emptyState("search", "Tugas tidak ditemukan", "Ubah filter status, kelas, atau kata kunci pencarian.")}</td></tr>`;

    return `
      <section class="page-head">
        <div>
          <span class="head-kicker"><span data-icon="activity"></span> Tugas &amp; Pantau Pengumpulan</span>
          <h2>Katalog Tugas Guru</h2>
          <p>Pantau status pengumpulan tugas per siswa lintas kelas.</p>
        </div>
        <div class="page-head-actions">
          <div class="quick-filters">
            <label class="select-field">
              <span data-icon="users"></span>
              <select id="taskClassFilter" aria-label="Pilih kelas">
                <option value="all">Semua Kelas</option>
                ${classOptions}
              </select>
            </label>
            <label class="select-field">
              <span data-icon="filter"></span>
              <select id="taskStatusFilter" aria-label="Filter status">
                ${statusOptions}
              </select>
            </label>
            <div class="search-field">
              <span data-icon="search"></span>
              <input type="search" id="taskSearch" placeholder="Cari judul tugas..." aria-label="Cari tugas" />
              <button class="search-clear" data-action="clearTaskSearch" aria-label="Bersihkan pencarian"><span data-icon="close"></span></button>
            </div>
          </div>
          <button class="btn btn-primary" data-action="addTask">Buat Tugas Baru</button>
        </div>
      </section>

      <div class="panel panel-pad">
        <div class="table-scroll">
          <table class="data-table" style="min-width: 100%;">
            <thead>
              <tr>
                <th>#</th>
                <th>Judul Tugas</th>
                <th>Kelas &amp; Mapel</th>
                <th>Tenggat Waktu</th>
                <th>Progres Pengumpulan</th>
                <th>Status</th>
                <th class="actions-col">Aksi</th>
              </tr>
            </thead>
            <tbody id="taskTable">
              ${tasks.length ? rows.join("") : empty}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  function mount(root) {
    // Event: change kelas filter
    root.addEventListener("change", (e) => {
      if (e.target.id === "taskClassFilter") {
        App().state.tasks.classId = e.target.value;
        App().renderPage();
      }
      if (e.target.id === "taskStatusFilter") {
        App().state.tasks.status = e.target.value;
        App().renderPage();
      }
    });

    // Event: search
    root.addEventListener("input", (e) => {
      if (e.target.id !== "taskSearch") return;
      App().state.tasks.search = e.target.value;
      App().renderPage();
    });

    // Event: clear search
    root.addEventListener("click", (e) => {
      if (e.target.dataset.action === "clearTaskSearch") {
        const input = root.querySelector("#taskSearch");
        if (input) {
          input.value = "";
          input.classList.remove("has-value");
          input.focus();
        }
        App().state.tasks.search = "";
        App().renderPage();
      }
    });

    // Event: buat tugas baru (buka modal/simple form)
    root.addEventListener("click", (e) => {
      if (e.target.dataset.action === "addTask") {
        UI.confirm({
          title: "Buat Tugas Baru",
          message: "Isi form tugas untuk diterbitkan ke kelas yang dipilih.",
          confirmText: "Buat tugas",
          tone: "primary",
          onConfirm: () => {
            const title = prompt("Judul tugas:");
            if (!title) return;
            const deadline = prompt("Tenggat waktu (YYYY-MM-DD):");
            if (!deadline) return;
            const mapel = prompt("Mata pelajaran (inf/pweb/mtk/jarkom):");
            if (!mapel) return;

            const newTask = {
              id: U.uid("tg"),
              title,
              kelas: App().state.tasks.classId || "x-rpl-1",
              mapel,
              deadline,
              status: "published",
              progress: { total: 25, submitted: 0, graded: 0 },
              createdAt: new Date().toISOString(),
            };

            // Simpan ke state
            App().state.tasks.push(newTask);
            UI.toast(`Tugas "${esc(title)}" berhasil dibuat!`, { title: "Tersimpan", type: "success" });
            App().addLog({
              action: "tambah_user",
              summary: `Membuat tugas baru "${title}" untuk kelas ${App().className(App().state.tasks.classId)}`,
            });
            App().renderPage();
          },
        });
      }
    });
  }

  window.Pages = window.Pages || {};
  window.Pages.tasks = { render, mount };
})(window);