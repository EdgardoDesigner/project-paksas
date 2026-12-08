/* ============================================================
   SIFORA — Halaman 4: Seluruh Tugas Guru (Pantau & Edit)
   ============================================================ */
(function (window) {
  "use strict";
  const U = window.SFUtils;
  const { esc } = U;
  const App = () => window.App;
  const STATUS_LABEL = { published: "Published", draft: "Draft", closed: "Ditutup" };

  function allTasks() {
    return App().state.assignments;
  }

  function filteredTasks() {
    const { status, search, teacherId } = App().state.ui.assignments;
    const classId = App().state.filters.classId;
    const q = search.trim().toLowerCase();
    return allTasks()
      .filter((t) => {
        if (status !== "all" && t.status !== status) return false;
        if (teacherId !== "all" && t.teacherId !== teacherId) return false;
        if (classId !== "all" && t.classId !== classId) return false;
        if (q) {
          const hay = [t.title, App().getUser(t.teacherId)?.name, App().className(t.classId), App().subjectName(t.subject), t.instructions]
            .join(" ").toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(a.deadline) - new Date(b.deadline));
  }

  function summary() {
    const tasks = allTasks();
    const overdue = tasks.filter((t) => t.status === "published" && App().dateStatus(t.deadline) === "overdue").length;
    const submitted = tasks.reduce((a, t) => a + t.submitted, 0);
    const total = tasks.reduce((a, t) => a + t.total, 0);
    return {
      total: tasks.length,
      published: tasks.filter((t) => t.status === "published").length,
      draft: tasks.filter((t) => t.status === "draft").length,
      closed: tasks.filter((t) => t.status === "closed").length,
      overdue,
      submissionRate: U.pct(submitted, total),
    };
  }

  function summaryHTML() {
    const s = summary();
    return `
      <div class="summary-chip">
        <span class="chip-icon tone-blue-soft">${UI.icon("clipboard", 15)}</span>
        <div><strong>${s.total}</strong><span>Total tugas lintas kelas</span></div>
      </div>
      <div class="summary-chip">
        <span class="chip-icon tone-green-soft">${UI.icon("checkCircle", 15)}</span>
        <div><strong>${s.published}</strong><span>Published &amp; terlihat murid</span></div>
      </div>
      <div class="summary-chip">
        <span class="chip-icon tone-slate-soft" style="background:#f1f5f9;color:#64748b;">${UI.icon("file", 15)}</span>
        <div><strong>${s.draft}</strong><span>Draft belum terbit</span></div>
      </div>
      <div class="summary-chip">
        <span class="chip-icon tone-orange-soft">${UI.icon("alert", 15)}</span>
        <div><strong>${s.overdue}</strong><span>Lewat tenggat · perlu dicek</span></div>
      </div>`;
  }

  function deadlineHTML(task) {
    const d = new Date(task.deadline);
    const status = App().dateStatus(task.deadline);
    const days = Math.round(Math.abs(d.getTime() - Date.now()) / 86400000);
    let note = "";
    let cls = "";
    if (task.status === "closed") {
      note = "Tugas ditutup";
    } else if (status === "overdue") {
      note = days === 0 ? "Lewat hari ini" : `Lewat ${days} hari`;
      cls = "is-overdue";
    } else if (days === 0) {
      note = "Hari ini";
      cls = "is-soon";
    } else if (status === "soon") {
      note = `Dalam ${days} hari`;
      cls = "is-soon";
    } else {
      note = `Dalam ${days} hari`;
    }
    return `<div class="deadline ${cls}">
      <strong>${U.fmtDate(d)}</strong>
      <span>${U.fmtTime(d)} WIB · ${note}</span>
    </div>`;
  }

  function progressHTML(task) {
    const percent = U.pct(task.submitted, task.total);
    const tone = percent >= 80 ? "green" : percent >= 50 ? "blue" : "orange";
    return `<div class="task-progress-cell">
      <div class="task-progress-meta"><strong>${task.submitted}/${task.total} siswa</strong><span>${percent}%</span></div>
      ${UI.progress(percent, tone, { thin: true })}
      <div class="task-progress-meta" style="margin:4px 0 0;"><span>${task.graded} sudah dinilai</span><span>${task.graded < task.submitted ? `${task.submitted - task.graded} antre` : "selesai"}</span></div>
    </div>`;
  }

  function rowsHTML(list) {
    if (!list.length) {
      return `<tr><td colspan="7" class="table-empty">${UI.emptyState("search", "Tugas tidak ditemukan", "Ubah filter status, guru, atau kata kunci pencarian. Filter kelas global juga memengaruhi daftar ini.")}</td></tr>`;
    }
    return list
      .map((t) => {
        const teacher = App().getUser(t.teacherId);
        return `
        <tr data-task-id="${t.id}">
          <td>
            <div class="cell-title">
              <strong>${esc(t.title)}</strong>
              <span>Dibuat ${U.fmtDate(t.createdAt)} · ${esc(App().subjectName(t.subject))}</span>
            </div>
          </td>
          <td>
            <div class="teacher-mini">
              ${UI.avatar(teacher || "?", "xs")}
              <div><strong>${esc(teacher?.name || "—")}</strong><span>${esc(teacher?.email || "")}</span></div>
            </div>
          </td>
          <td>
            <div class="cell-sub">
              <strong>${esc(App().className(t.classId))}</strong>
              <span>${esc(App().subjectName(t.subject))}</span>
            </div>
          </td>
          <td>${deadlineHTML(t)}</td>
          <td>${progressHTML(t)}</td>
          <td>${UI.statusBadge(t.status)}</td>
          <td class="actions-col">
            <button class="btn btn-ghost btn-sm" data-task-action="edit">${UI.icon("edit", 14)} Edit Tugas</button>
          </td>
        </tr>`;
      })
      .join("");
  }

  function footHTML(list) {
    const all = allTasks();
    return `<span>Menampilkan <strong>${list.length}</strong> dari <strong>${all.length}</strong> tugas${App().state.filters.classId !== "all" ? ` · kelas ${esc(App().className(App().state.filters.classId))}` : ""}</span>
      <span class="page-size">${UI.icon("trendUp", 12)} Rata-rata pengumpulan: <strong>${U.pct(all.reduce((a, t) => a + t.submitted, 0), all.reduce((a, t) => a + t.total, 0))}%</strong></span>`;
  }

  function render() {
    const ui = App().state.ui.assignments;
    const s = summary();
    const tabs = [
      ["all", "Semua", s.total],
      ["published", "Published", s.published],
      ["draft", "Draft", s.draft],
      ["closed", "Ditutup", s.closed],
    ]
      .map(([v, label, count]) => `<button class="tab-pill ${ui.status === v ? "is-active" : ""}" data-task-tab="${v}">${label}<span class="count">${count}</span></button>`)
      .join("");

    const teacherOptions = App()
      .state.users.filter((u) => u.role === "guru")
      .map((u) => `<option value="${u.id}" ${ui.teacherId === u.id ? "selected" : ""}>${esc(u.name)}</option>`)
      .join("");

    const list = filteredTasks();

    return `
      <section class="page-head">
        <div>
          <span class="head-kicker">${UI.icon("clipboard", 13)} Katalog tugas · ${s.total} tugas</span>
          <h2>Seluruh Tugas Guru</h2>
          <p>Pantau seluruh tugas yang dibuat guru lintas kelas. Perubahan oleh Super Admin wajib menyertakan catatan dan tercatat pada audit log.</p>
        </div>
        <div class="page-head-actions">
          <button class="btn btn-ghost" data-task-action="open-audit">${UI.icon("history", 16)} Lihat audit</button>
          <button class="btn btn-primary" data-task-action="export">${UI.icon("download", 16)} Ekspor tugas</button>
        </div>
      </section>

      <div class="summary-strip">${summaryHTML()}</div>

      <div class="panel table-panel">
        <div class="toolbar">
          <div class="toolbar-left">
            <div class="tab-pills" role="tablist" aria-label="Filter status tugas">${tabs}</div>
            <div class="search-field">
              <span data-icon="search"></span>
              <input type="search" id="taskSearch" placeholder="Cari judul tugas, guru, atau kelas…" value="${esc(ui.search)}" aria-label="Cari tugas" />
            </div>
          </div>
          <div class="toolbar-right">
            <label class="select-field">
              <span data-icon="users"></span>
              <select id="taskTeacherFilter" aria-label="Filter guru pembuat">
                <option value="all">Semua guru</option>
                ${teacherOptions}
              </select>
            </label>
            <span class="audit-count"><i></i> Sinkron dengan dashboard guru</span>
          </div>
        </div>

        <div class="table-scroll">
          <table class="data-table" style="min-width:1080px;">
            <thead>
              <tr>
                <th>Judul Tugas</th>
                <th>Guru Pembuat</th>
                <th>Kelas &amp; Mapel</th>
                <th>Tenggat Waktu</th>
                <th>Progres Pengumpulan</th>
                <th>Status</th>
                <th class="actions-col">Aksi</th>
              </tr>
            </thead>
            <tbody id="taskTableBody">${rowsHTML(list)}</tbody>
          </table>
        </div>
        <div class="table-foot" id="taskTableFoot">${footHTML(list)}</div>
      </div>`;
  }

  function refreshTable(root) {
    const list = filteredTasks();
    const tbody = root.querySelector("#taskTableBody");
    const foot = root.querySelector("#taskTableFoot");
    if (tbody) tbody.innerHTML = rowsHTML(list);
    if (foot) foot.innerHTML = footHTML(list);
    Icons.hydrate(tbody);
  }

  function openEdit(taskId) {
    const task = App().state.assignments.find((t) => t.id === taskId);
    if (!task) return;
    const teacher = App().getUser(task.teacherId);
    const before = { ...task };

    const body = `
      <div class="detail-spotlight">
        ${UI.avatar(teacher || "?", "lg")}
        <div class="spot-copy">
          <strong>${esc(teacher?.name || "—")}</strong>
          <span>${esc(App().className(task.classId))} · ${esc(App().subjectName(task.subject))}</span>
          <div class="detail-chips">
            <span class="chip">${UI.icon("users", 12)}${task.submitted}/${task.total} terkumpul</span>
            <span class="chip">${UI.icon("checkCircle", 12)}${task.graded} dinilai</span>
            ${UI.statusBadge(task.status)}
          </div>
        </div>
      </div>

      <form id="taskForm" novalidate>
        <div class="form-grid">
          <div class="form-field span-2">
            <label for="tfTitle">Judul tugas <span class="req">*</span></label>
            <input class="input" id="tfTitle" value="${esc(task.title)}" required />
          </div>
          <div class="form-field">
            <label for="tfDeadline">Tenggat waktu <span class="req">*</span></label>
            <input class="input" type="datetime-local" id="tfDeadline" value="${U.toLocalInput(task.deadline)}" required />
          </div>
          <div class="form-field">
            <label for="tfStatus">Status publikasi <span class="req">*</span></label>
            <select class="select" id="tfStatus">
              <option value="published" ${task.status === "published" ? "selected" : ""}>Published — terlihat murid</option>
              <option value="draft" ${task.status === "draft" ? "selected" : ""}>Draft — belum terbit</option>
              <option value="closed" ${task.status === "closed" ? "selected" : ""}>Ditutup — tidak menerima pengumpulan</option>
            </select>
          </div>
          <div class="form-field span-2">
            <label for="tfInstructions">Instruksi tugas <span class="req">*</span></label>
            <textarea class="textarea" id="tfInstructions" style="min-height:120px;" required>${esc(task.instructions)}</textarea>
            <span class="field-help">Perubahan instruksi langsung terbaca oleh guru dan murid pada tugas ini.</span>
          </div>
          <div class="form-field span-2">
            <label for="tfNote">Catatan perubahan <span class="req">*</span></label>
            <textarea class="textarea" id="tfNote" style="min-height:76px;" placeholder="Contoh: Perpanjangan tenggat karena kegiatan sekolah, disetujui kepala program." required></textarea>
            <span class="field-help">Catatan ini otomatis masuk ke audit log dan dapat dilihat guru sebagai jejak perubahan.</span>
          </div>
        </div>
        <div class="form-note section-gap">${UI.icon("shield", 16)}<span>Sebagai Super Admin, perubahan Anda akan tercatat dengan nama akun, waktu, dan ringkasan field yang berubah.</span></div>
      </form>`;

    UI.drawer.open({
      title: "Edit Tugas Guru",
      subtitle: "Perubahan terkontrol dengan catatan audit wajib.",
      eyebrow: "Mode pengawasan",
      icon: "edit",
      tone: "orange",
      body,
      footer: `
        <button class="btn btn-ghost" data-close>Batal</button>
        <button class="btn btn-primary" type="submit" form="taskForm">${UI.icon("check", 16)} Simpan Perubahan</button>`,
      onMount: (h) => {
        const form = h.root.querySelector("#taskForm");
        form.addEventListener("submit", (e) => {
          e.preventDefault();
          const title = h.root.querySelector("#tfTitle").value.trim();
          const deadline = h.root.querySelector("#tfDeadline").value;
          const status = h.root.querySelector("#tfStatus").value;
          const instructions = h.root.querySelector("#tfInstructions").value.trim();
          const note = h.root.querySelector("#tfNote").value.trim();

          if (!title || !deadline || !instructions) {
            UI.toast("Judul, tenggat, dan instruksi wajib diisi.", { title: "Data belum lengkap", type: "warn" });
            return;
          }
          if (note.length < 8) {
            UI.toast("Catatan perubahan wajib diisi minimal 8 karakter.", { title: "Catatan audit diperlukan", type: "warn" });
            h.root.querySelector("#tfNote").focus();
            return;
          }
          const changes = [];
          if (title !== before.title) changes.push(`judul "${before.title}" → "${title}"`);
          if (deadline !== U.toLocalInput(before.deadline)) changes.push(`tenggat ${U.fmtDateTime(before.deadline)} → ${U.fmtDateTime(deadline)}`);
          if (status !== before.status) changes.push(`status ${STATUS_LABEL[before.status]} → ${STATUS_LABEL[status]}`);
          if (instructions !== before.instructions) changes.push("instruksi diperbarui");
          if (!changes.length) {
            UI.toast("Tidak ada perubahan yang perlu disimpan.", { title: "Tidak ada perubahan", type: "info" });
            return;
          }

          Object.assign(task, {
            title, deadline, status, instructions,
            updatedAt: new Date().toISOString(),
            updatedBy: "Ahmad Rizaldi",
          });
          App().addLog({
            action: "edit_tugas",
            summary: `Mengubah tugas "${before.title}" (${App().className(task.classId)} · ${App().subjectName(task.subject)}): ${changes.join("; ")}. Catatan: ${note}`,
            target: `Tugas · ${App().className(task.classId)}`,
          });
          App().save();
          h.close();
          App().renderPage();
          UI.toast("Perubahan tugas tersimpan dan audit log diperbarui.", { title: "Tugas diperbarui" });
        });
      },
    });
  }

  function exportTasks() {
    const list = filteredTasks();
    const rows = [
      ["Judul Tugas", "Guru Pembuat", "Kelas", "Mata Pelajaran", "Tenggat", "Status", "Terkumpul", "Total Siswa", "Sudah Dinilai", "Instruksi"],
      ...list.map((t) => [
        t.title,
        App().getUser(t.teacherId)?.name || "",
        App().className(t.classId),
        App().subjectName(t.subject),
        U.fmtDateTime(t.deadline),
        STATUS_LABEL[t.status],
        t.submitted,
        t.total,
        t.graded,
        t.instructions,
      ]),
    ];
    U.downloadCsv(`daftar-tugas-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    App().addLog({
      action: "ekspor_data",
      summary: `Mengekspor ${list.length} tugas lintas kelas ke CSV.`,
      target: "Laporan · Tugas",
    });
    UI.toast(`${list.length} tugas diekspor ke CSV.`, { title: "Ekspor selesai" });
  }

  function mount(root) {
    root.addEventListener("click", (e) => {
      const tab = e.target.closest("[data-task-tab]");
      if (tab) {
        App().state.ui.assignments.status = tab.dataset.taskTab;
        App().renderPage();
        return;
      }
      const actionBtn = e.target.closest("[data-task-action]");
      if (actionBtn) {
        const action = actionBtn.dataset.taskAction;
        if (action === "export") return exportTasks();
        if (action === "open-audit") return App().navigate("audit");
        if (action === "edit") {
          const row = actionBtn.closest("[data-task-id]");
          if (row) openEdit(row.dataset.taskId);
          return;
        }
      }
      const editRow = e.target.closest("[data-task-id] [data-task-action='edit']");
      if (editRow) return;
    });

    root.addEventListener("input", (e) => {
      if (e.target.id !== "taskSearch") return;
      App().state.ui.assignments.search = e.target.value;
      refreshTable(root);
    });

    root.addEventListener("change", (e) => {
      if (e.target.id !== "taskTeacherFilter") return;
      App().state.ui.assignments.teacherId = e.target.value;
      refreshTable(root);
    });
  }

  window.Pages = window.Pages || {};
  window.Pages.assignments = { render, mount, openEdit };
})(window);
