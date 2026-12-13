/* ============================================================
   SIFORA — Halaman 1: Ringkasan Kelas Guru
   ============================================================ */
(function (window) {
  "use strict";
  const U = window.SFUtils;
  const { esc } = U;
  const App = () => window.App;

  function kpiData() {
    const cls = App().state.filters.classId;
    const students = cls !== "all" ? App().classStudents(cls) : [];
    const tasks = App().state.tasks;
    const publishedTasks = tasks.filter((t) => t.status === "published" && (cls === "all" || t.kelas === cls));
    const draftTasks = tasks.filter((t) => t.status === "draft" && (cls === "all" || t.kelas === cls));
    const closedTasks = tasks.filter((t) => t.status === "closed" && (cls === "all" || t.kelas === cls));

    const overdue = publishedTasks.filter((t) => {
      const d = new Date(t.deadline);
      return d < new Date() && t.progress.submitted < t.progress.total;
    }).length;

    const completeness = students.length
      ? Math.round((students.filter(s => s.status === "aktif").length / students.length) * 100)
      : 0;

    return {
      studentsActive: students.filter(s => s.status === "aktif").length,
      studentsPending: students.filter(s => s.status === "pending").length,
      studentsNonaktif: students.filter(s => s.status === "nonaktif").length,
      tasksPublished: publishedTasks.length,
      tasksDraft: draftTasks.length,
      tasksClosed: closedTasks.length,
      tasksOverdue: overdue,
      completeness,
    };
  }

  function kpiCards() {
    const d = kpiData();
    return `
      <div class="kpi-grid">
        <div class="kpi-card k-blue" data-kpi="students">
          <div class="kpi-top"><span class="kpi-icon tone-blue-soft-bg"><span data-icon="users"></span></span></div>
          <div class="kpi-value tnum">${U.fmtNum(d.studentsActive)}</div>
          <div class="kpi-label">Siswa Aktif</div>
          <div class="kpi-foot">${U.fmtNum(d.studentsPending)} menunggu aktivasi</div>
        </div>
        <div class="kpi-card k-violet" data-kpi="tasks">
          <div class="kpi-top"><span class="kpi-icon tone-violet-soft-bg"><span data-icon="activity"></span></span></div>
          <div class="kpi-value tnum">${U.fmtNum(d.tasksPublished)}</div>
          <div class="kpi-label">Tugas Published</div>
          <div class="kpi-foot">${d.tasksOverdue} lewat tenggat</div>
        </div>
        <div class="kpi-card k-orange" data-kpi="overdue">
          <div class="kpi-top"><span class="kpi-icon tone-orange-soft-bg"><span data-icon="alert"></span></span></div>
          <div class="kpi-value tnum">${U.fmtNum(d.tasksOverdue)}</div>
          <div class="kpi-label">Lewat Tenggat</div>
          <div class="kpi-foot">Perlu pengecekan</div>
        </div>
        <div class="kpi-card k-green" data-kpi="completeness">
          <div class="kpi-top"><span class="kpi-icon tone-green-soft-bg"><span data-icon="checkCircle"></span></span></div>
          <div class="kpi-value tnum">${d.completeness}%</div>
          <div class="kpi-label">Kelengkapan</div>
          <div class="kpi-foot">${U.fmtNum(d.studentsActive)} dari ${U.fmtNum(students.length || 0)} siswa aktif</div>
        </div>
      </div>`;
  }

  function classSummary() {
    const clsId = App().state.filters.classId;
    const students = clsId !== "all" ? App().classStudents(clsId) : [];
    const tasks = App().state.tasks;
    const publishedTasks = tasks.filter((t) => t.status === "published" && (clsId === "all" || t.kelas === clsId));

    const avgProgress = students.length
      ? Math.round(students.reduce((sum, s) => sum + (s.progress || 0), 0) / students.length)
      : 0;

    return `
      <div class="panel panel-pad">
        <div class="panel-head">
          <div>
            <div class="panel-title-row">
              <span class="title-ico"><span data-icon="target"></span></span>
              <h3>Ringkasan ${clsId !== "all" ? App().className(clsId) : "Kelas Semua"}</h3>
            </div>
            <p>Lihat detail siswa, materi, tugas, dan nilai untuk kelas terpilih.</p>
          </div>
        </div>
        <div class="kpi-grid section-gap">
          <div class="kpi-card k-blue">
            <div class="kpi-top"><span class="kpi-icon tone-blue-soft-bg"><span data-icon="users"></span></span></div>
            <div class="kpi-value tnum">${U.fmtNum(students.length)}</div>
            <div class="kpi-label">Total Siswa</div>
            <div class="kpi-foot">${students.filter(s => s.status === "aktif").length} aktif · ${students.filter(s => s.status === "pending").length} menunggu</div>
          </div>
          <div class="kpi-card k-violet">
            <div class="kpi-top"><span class="kpi-icon tone-violet-soft-bg"><span data-icon="book"></span></span></div>
            <div class="kpi-value tnum">${publishedTasks.length}</div>
            <div class="kpi-label">Tugas Aktif</div>
            <div class="kpi-foot">${publishedTasks.reduce((a, t) => a + t.progress.submitted, 0)}/${publishedTasks.reduce((a, t) => a + t.progress.total, 0)} terkum</div>
          </div>
          <div class="kpi-card k-orange">
            <div class="kpi-top"><span class="kpi-icon tone-orange-soft-bg"><span data-icon="alert"></span></span></div>
            <div class="kpi-value tnum">${tasks.filter(t => t.status === "overdue").length}</div>
            <div class="kpi-label">Tugas Lewat</div>
            <div class="kpi-foot">${tasks.filter(t => t.status === "overdue").length} perlu segera dicek</div>
          </div>
          <div class="kpi-card k-green">
            <div class="kpi-top"><span class="kpi-icon tone-green-soft-bg"><span data-icon="checkCircle"></span></span></div>
            <div class="kpi-value tnum">${avgProgress}%</div>
            <div class="kpi-label">Rata-rata Progress</div>
            <div class="kpi-foot">${students.length} siswa di rata-kan</div>
          </div>
        </div>
        <div class="section-gap" style="margin-top:14px;">
          <button class="btn btn-primary" data-action="open-quick-grades">Input Nilai Cepat <span data-icon="arrowRight"></span></button>
          <button class="btn btn-ghost" data-action="open-add-class">Tambah Kelas <span data-icon="plus"></span></button>
          <button class="btn btn-ghost" data-action="open-students">Lihat Daftar Siswa <span data-icon="users"></span></button>
          <button class="btn btn-ghost" data-action="open-materials">Kelola Materi <span data-icon="image"></span></button>
          <button class="btn btn-ghost" data-action="open-tasks">Lihat Tugas <span data-icon="activity"></span></button>
          <button class="btn btn-ghost" data-action="open-quiz">Mulai Quiz <span data-icon="calculator"></span></button>
        </div>
      </div>`;
  }

  function render() {
    const clsId = App().state.filters.classId;
    const classOptions = window.SF_DATA.classes
      .map((c) => `<option value="${c.id}" ${clsId === c.id ? "selected" : ""}>${esc(c.name)} — ${esc(c.mapel)}</option>`)
      .join("");

    return `
      <section class="page-head">
        <div>
          <span class="head-kicker"><span data-icon="sparkle"></span> Dashboard Guru · ${new Date().toLocaleDateString("id-ID")}</span>
          <h2>Selamat datang, ${U.fmtNum(kpiData().studentsActive)} siswa aktif</h2>
          <p>Pusat kontrol kelas dan materi pembelajaran untuk kerja harian guru.</p>
        </div>
        <div class="page-head-actions">
          <div class="quick-filters">
            <label class="select-field">
              <span data-icon="filter"></span>
              <select id="filterClass" aria-label="Pilih kelas aktif">
                <option value="all">Semua Kelas</option>
                ${classOptions}
              </select>
            </label>
          </div>
          <button class="btn btn-primary" data-action="open-quick-grades">Input Nilai</button>
          <button class="btn btn-ghost" data-action="open-add-class">Tambah Kelas</button>
          <button class="btn btn-ghost" data-action="open-quiz">Quiz</button>
        </div>
      </section>

      ${kpiCards()}

      ${classSummary()}
      ${this.renderBottomNav()}
      `;
  }

  function renderBottomNav() {
    const isMobile = window.innerWidth <= 768;
    return `
      <div id="bottom-nav" style="display: ${isMobile ? 'flex' : 'none'};">
        <div style="flex: 1;">
          <a href="#dashboard" class="bottom-nav-link ${App().state.page === 'dashboard' ? 'active' : ''}" data-page="dashboard">
            <span data-icon="grid"></span>
            <span>Dashboard</span>
          </a>
        </div>
        <div style="flex: 1;">
          <a href="#quick-grades" class="bottom-nav-link ${App().state.page === 'quick-grades' ? 'active' : ''}" data-page="quick-grades">
            <span data-icon="calculator"></span>
            <span>Nilai</span>
          </a>
        </div>
        <div style="flex: 1;">
          <a href="#students" class="bottom-nav-link ${App().state.page === 'students' ? 'active' : ''}" data-page="students">
            <span data-icon="users"></span>
            <span>Siswa</span>
          </a>
        </div>
        <div style="flex: 1;">
          <a href="#quiz" class="bottom-nav-link ${App().state.page === 'quiz' ? 'active' : ''}" data-page="quiz">
            <span data-icon="calculator"></span>
            <span>Quiz</span>
          </a>
        </div>
      </div>
    `;
  }

  function mount(root) {
    root.addEventListener("click", (e) => {
      const actionBtn = e.target.closest("[data-action]");
      if (!actionBtn) return;
      const action = actionBtn.dataset.action;
      if (action === "open-quick-grades") {
        App.navigate("quick-grades");
      } else if (action === "open-add-class") {
        window.Pages.addclass.render();
      } else if (action === "open-students") {
        App.navigate("students");
      } else if (action === "open-materials") {
        App.navigate("materials");
      } else if (action === "open-tasks") {
        App.navigate("tasks");
      } else if (action === "open-quiz") {
        App.startQuiz();
      }
    });
  }

  window.Pages = window.Pages || {};
  window.Pages.dashboard = { render, mount };
})(window);