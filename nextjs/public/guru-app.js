// State aplikasi guru. Data dimuat dari API (PostgreSQL via Docker).
var state = {
  activeTab: "overview",
  activeClassId: null,
  classes: [],
  dirtyGrades: {},
  reviewAssignmentId: null,
  reviewData: null,
  reviewDetail: null,
  reviewStudentId: null,
  reviewFilter: "all",
  reviewError: "",
  reviewLoading: false,
  ready: false
};

async function guruApi(action, payload) {
  const res = await fetch("/api/guru/action", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, payload })
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Gagal menyimpan data");
  return json.result;
}

async function loadGuruData(preferredClassId, options = {}) {
  const res = await fetch("/api/guru/data", { cache: "no-store" });
  if (!res.ok) throw new Error("Gagal memuat data guru");
  const data = await res.json();
  state.classes = data.classes || [];
  state.ready = true;
  const want = preferredClassId !== undefined ? preferredClassId : state.activeClassId;
  const found = state.classes.find((c) => String(c.id) === String(want));
  state.activeClassId = found ? found.id : state.classes[0] ? state.classes[0].id : null;
  syncHeader();
  if (options.render !== false) renderCurrentTab();
}

function isEditingField() {
  const el = document.activeElement;
  if (!el) return false;
  const tag = (el.tagName || "").toUpperCase();
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

var searchRenderTimer = null;
function scheduleTeacherSearch() {
  clearTimeout(searchRenderTimer);
  searchRenderTimer = setTimeout(function () {
    renderCurrentTab();
    var input = document.getElementById("searchInput");
    if (input) {
      input.focus({ preventScroll: true });
      var end = input.value.length;
      try { input.setSelectionRange(end, end); } catch (_) {}
    }
  }, 120);
}

// Perbarui data di latar belakang tanpa menggambar ulang halaman yang sedang dibuka.
var guruPollInFlight = false;
setInterval(function () {
  if (!state.ready) return;
  if (guruPollInFlight) return;
  if (Object.keys(state.dirtyGrades).length) return;
  if (isEditingField()) return;
  guruPollInFlight = true;
  loadGuruData(undefined, { render: false }).catch(function () {}).finally(function () {
    guruPollInFlight = false;
  });
}, 15000);

function getActiveClass() {
  return state.classes.find((c) => String(c.id) === String(state.activeClassId)) || state.classes[0] || null;
}

function showToast(msg, icon = "check_circle") {
  const el = document.getElementById("toast");
  document.getElementById("toastIcon").textContent = icon;
  document.getElementById("toastText").textContent = msg;
  el.classList.add("show");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => el.classList.remove("show"), 2700);
}

function openModal(id) {
  document.getElementById(id).classList.add("open");
}

function closeModal(id) {
  document.getElementById(id).classList.remove("open");
}

var lastStudentCredentials = "";
function showStudentCredentials(credentials) {
  const rows = Array.isArray(credentials) ? credentials : [credentials];
  lastStudentCredentials = rows.map((item) => `Username/NIS: ${item.nis}\nPassword: ${item.initialPassword}`).join("\n\n");
  const target = document.getElementById("studentCredentialsText");
  if (target) target.textContent = lastStudentCredentials;
  openModal("studentCredentialsModal");
}

function copyStudentCredentials() {
  if (!lastStudentCredentials) return;
  navigator.clipboard?.writeText(lastStudentCredentials).then(() => showToast("Kredensial berhasil disalin."));
}

function extractYouTubeId(url) {
  if (!url) return "";
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return match ? match[1] : "";
}

function computeClassStats(cls) {
  if (!cls) return { totalStudents: 0, publishedTasks: 0, overdueTasks: 0, completionPct: 0 };
  const activeStudents = cls.students.filter((s) => s.active);
  const totalStudents = activeStudents.length;
  const publishedTasks = cls.assignments.filter((a) => a.status === "Published").length;
  const today = new Date().toISOString().slice(0, 10);
  const overdueTasks = cls.assignments.filter((a) => a.deadline && a.deadline < today).length;

  const components = ["tugas1", "kuis1", "praktik"];
  const totalSlots = totalStudents * components.length;
  let filledSlots = 0;

  activeStudents.forEach((s) => {
    components.forEach((comp) => {
      const val = s.scores[comp];
      if (typeof val === "number" && !Number.isNaN(val)) filledSlots++;
    });
  });

  const completionPct = totalSlots > 0 ? Math.round((filledSlots / totalSlots) * 100) : 0;
  return { totalStudents, publishedTasks, overdueTasks, completionPct };
}

function changeActiveClass(classId) {
  state.activeClassId = classId;
  state.dirtyGrades = {};
  state.reviewAssignmentId = null;
  state.reviewData = null;
  state.reviewDetail = null;
  syncHeader();
  renderCurrentTab();
}

function switchTab(tabName) {
  state.activeTab = tabName;
  if (tabName !== "assignments") {
    state.reviewAssignmentId = null;
    state.reviewData = null;
    state.reviewDetail = null;
  }
  const mobileTab = tabName === "overview" || tabName === "materials" ? "overview" : (tabName === "grades" || tabName === "assignments" || tabName === "quiz" ? "assignments" : "students");
  document.querySelectorAll(".nav-item[data-tab], .gnav-btn, .class-tab").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === (btn.classList.contains("gnav-btn") ? mobileTab : tabName));
  });
  const breadcrumb = document.getElementById("teacherBreadcrumb");
  const cls = getActiveClass();
  if (breadcrumb) breadcrumb.textContent = tabName === "overview"
    ? "Guru · Kelas saya"
    : `Guru · ${cls ? `${cls.name} · ${cls.subject}` : "Kelas"} · ${({ materials: "Struktur materi", students: "Siswa", assignments: "Tugas", grades: "Nilai", quiz: "Quiz" })[tabName] || ""}`;
  renderCurrentTab();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function toggleTeacherSidebar() {
  const workspace = document.querySelector(".workspace");
  const toggle = document.querySelector(".teacher-menu-toggle");
  if (!workspace || !toggle) return;
  const collapsed = workspace.classList.toggle("sidebar-is-collapsed");
  toggle.setAttribute("aria-expanded", String(!collapsed));
  toggle.setAttribute("aria-label", collapsed ? "Buka menu guru" : "Tutup menu guru");
  toggle.classList.toggle("is-collapsed", collapsed);
}

async function teacherLogout() {
  try { await fetch("/api/auth/logout", { method: "POST" }); } catch (_) {}
  try { localStorage.removeItem("sifora_auth_session_v1"); } catch (_) {}
  window.location.assign("/login");
}

function syncHeader() {
  const cls = getActiveClass();
  const selector = document.getElementById("classSelector");
  if (!selector) return;

  selector.innerHTML = state.classes
    .map((c) => `<option value="${escapeOverviewText(c.id)}" ${cls && String(c.id) === String(cls.id) ? "selected" : ""}>${escapeOverviewText(c.name)} — ${escapeOverviewText(c.subject)}</option>`)
    .join("");

  const pendingCount = state.classes.reduce((sum, item) => sum + (item.assignments || []).reduce((n, assignment) => n + Number(assignment.submitted || 0), 0), 0);
  const studentPill = document.getElementById("pillStudents");
  const materialPill = document.getElementById("pillMaterials");
  const assignmentPill = document.getElementById("pillAssignments");
  if (studentPill) studentPill.textContent = cls ? computeClassStats(cls).totalStudents : 0;
  if (materialPill) materialPill.textContent = cls ? cls.materials.length : 0;
  if (assignmentPill) assignmentPill.textContent = pendingCount;

  const classList = document.getElementById("teacherClassList");
  if (classList) {
    const colors = ["#2456E0", "#0F766E", "#6D28D9", "#C2410C", "#BE185D", "#0369A1"];
    classList.innerHTML = state.classes.map((item, index) => `
      <button type="button" class="teacher-sidebar-class ${cls && String(cls.id) === String(item.id) ? "active" : ""}" data-sidebar-class="${escapeOverviewText(item.id)}" aria-current="${cls && String(cls.id) === String(item.id) ? "true" : "false"}">
        <span class="teacher-sidebar-dot" style="background:${colors[index % colors.length]}"></span>
        <span>${escapeOverviewText(item.name)} · ${escapeOverviewText(item.subject)}</span>
      </button>`).join("");
    classList.querySelectorAll("[data-sidebar-class]").forEach((button) => {
      button.addEventListener("click", () => {
        changeActiveClass(button.getAttribute("data-sidebar-class"));
        switchTab("materials");
      });
    });
  }
  const breadcrumb = document.getElementById("teacherBreadcrumb");
  if (breadcrumb) breadcrumb.textContent = state.activeTab === "overview"
    ? "Guru · Kelas saya"
    : `Guru · ${cls ? `${cls.name} · ${cls.subject}` : "Kelas"} · ${({ materials: "Struktur materi", students: "Siswa", assignments: "Tugas", grades: "Nilai", quiz: "Quiz" })[state.activeTab] || ""}`;

  if (!cls) {
    document.getElementById("heroClassBadge").textContent = "Belum ada kelas";
    document.getElementById("heroTitle").textContent = "Workspace Guru";
    document.getElementById("heroDesc").textContent = "Tambahkan kelas pertama untuk mulai mengelola siswa, materi, tugas, dan nilai.";
    return;
  }

  document.getElementById("heroClassBadge").textContent = `${cls.name} • ${cls.subject} (${cls.term})`;
  document.getElementById("heroTitle").textContent = `Dashboard Guru — ${cls.name}`;
  document.getElementById("heroDesc").textContent = `Mata Pelajaran: ${cls.subject} • Kelola siswa, materi (foto & video YT), tugas, dan input nilai cepat.`;
}

async function handleAddClass(e) {
  e.preventDefault();
  const name = document.getElementById("newClassName").value.trim();
  const subject = document.getElementById("newClassSubject").value.trim();
  const term = document.getElementById("newClassTerm").value.trim() || "2026/2027";
  if (!name || !subject) return;

  try {
    const result = await guruApi("createClass", { name, subject, term });
    e.target.reset();
    closeModal("classModal");
    await loadGuruData(result && result.id);
    showToast(`Kelas "${name} — ${subject}" berhasil ditambahkan!`);
  } catch (err) {
    showToast("Gagal menambah kelas. Coba lagi.", "error");
    console.error(err);
  }
}

function escapeOverviewText(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
  });
}

function renderOverview() {
  const classes = state.classes || [];
  const totals = classes.reduce((sum, item) => {
    const activeStudents = (item.students || []).filter((student) => student.active);
    sum.students += activeStudents.length;
    sum.submitted += (item.assignments || []).reduce((n, assignment) => n + Number(assignment.submitted || 0), 0);
    activeStudents.forEach((student) => ["tugas1", "kuis1", "praktik"].forEach((component) => {
      const score = student.scores[component];
      if (typeof score === "number") { sum.gradeTotal += score; sum.gradeCount++; }
    }));
    return sum;
  }, { students: 0, submitted: 0, gradeTotal: 0, gradeCount: 0 });
  const average = totals.gradeCount ? (totals.gradeTotal / totals.gradeCount).toLocaleString("id-ID", { maximumFractionDigits: 1 }) : "—";
  const colors = ["#2456E0", "#0F766E", "#6D28D9", "#C2410C", "#BE185D", "#0369A1"];
  return `
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-top">
          <div class="kpi-label">Siswa Aktif</div>
          <div class="kpi-icon"><span class="ms ms-fill">groups</span></div>
        </div>
        <div class="kpi-value">${totals.students}</div>
        <div class="kpi-hint">Di semua kelas yang Anda ampu</div>
      </div>
      <div class="kpi-card orange">
        <div class="kpi-top">
          <div class="kpi-label">Pengumpulan</div>
          <div class="kpi-icon"><span class="ms ms-fill">fact_check</span></div>
        </div>
        <div class="kpi-value">${totals.submitted}</div>
        <div class="kpi-hint">Terkirim dari semua kelas</div>
      </div>
      <div class="kpi-card green">
        <div class="kpi-top">
          <div class="kpi-label">Rata-rata nilai</div>
          <div class="kpi-icon"><span class="ms ms-fill">monitoring</span></div>
        </div>
        <div class="kpi-value">${average}</div>
        <div class="kpi-hint">Dari nilai yang sudah diinput</div>
      </div>
    </div>

    <section class="panel teacher-classes-panel">
      <div class="panel-header">
        <div><div class="panel-title">Kelas saya</div><div class="panel-sub">Pilih mapel untuk mengelola materi, siswa, tugas, dan nilai.</div></div>
        <button class="btn btn-primary" onclick="openModal('classModal')"><span class="ms ms-sm">add</span><span>Tambah kelas / mapel</span></button>
      </div>
      ${classes.length ? `
          <div class="teacher-course-grid">
            ${classes.map((item) => {
              const color = colors[classes.indexOf(item) % colors.length];
              const students = (item.students || []).filter((student) => student.active).length;
              const submitted = (item.assignments || []).reduce((n, assignment) => n + Number(assignment.submitted || 0), 0);
              const published = (item.assignments || []).filter((assignment) => assignment.status === "Published").length;
              return `<button type="button" class="teacher-course-card" data-open-class="${escapeOverviewText(item.id)}" style="--course-color:${color}">
                <span class="teacher-course-subject">${escapeOverviewText(item.subject || "Mapel")}</span>
                <span class="teacher-course-meta">${students} siswa · ${(item.materials || []).length} materi</span>
                <span class="teacher-course-teacher">${escapeOverviewText(item.term || "Kelas aktif")}</span>
                <span class="teacher-course-foot"><span>${published} tugas aktif</span><span class="teacher-course-badge">${submitted} pengumpulan</span></span>
              </button>`;
            }).join("")}
          </div>
      ` : `<div class="empty-state">Belum ada kelas. Tambahkan kelas untuk mulai mengelola pembelajaran.</div>`}
    </section>
  `;
}

function renderGrades(cls, query) {
  const filtered = cls.students.filter(
    (s) => s.active && (s.name.toLowerCase().includes(query) || s.nis.toLowerCase().includes(query))
  );

  const getDisplayVal = (student, comp) => {
    const key = `${student.id}:${comp}`;
    if (Object.prototype.hasOwnProperty.call(state.dirtyGrades, key)) {
      return state.dirtyGrades[key];
    }
    return student.scores[comp] ?? "";
  };

  const calcAvg = (student) => {
    const vals = ["tugas1", "kuis1", "praktik"].map((comp) => {
      const raw = getDisplayVal(student, comp);
      if (raw === "" || raw === null || raw === undefined) return null;
      const num = Number(raw);
      return !Number.isNaN(num) && num >= 0 && num <= 100 ? num : null;
    }).filter((v) => v !== null);

    if (!vals.length) return "-";
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    return avg.toFixed(1);
  };

  const dirtyCount = Object.keys(state.dirtyGrades).length;

  return `
    <div class="panel">
      <div class="panel-header">
        <div>
          <div class="panel-title">Input Nilai Cepat — ${cls.name}</div>
          <div class="panel-sub">Rentang nilai valid: 0 – 100 • Perubahan belum tersimpan: <strong>${dirtyCount}</strong> sel</div>
        </div>
        <button class="btn btn-success" onclick="saveAllGrades()">
          <span class="ms ms-sm">save</span>
          <span>Simpan Semua Perubahan</span>
        </button>
      </div>

      ${
        filtered.length === 0
          ? `<div class="empty-state"><span class="ms ms-lg">person_off</span><div>Belum ada siswa aktif yang cocok di kelas ini. Tambahkan siswa di menu <strong>Daftar Siswa</strong>.</div></div>`
          : `
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th class="sticky-col">Siswa</th>
                <th>Tugas 1</th>
                <th>Kuis 1</th>
                <th>Praktik</th>
                <th>Rata-rata</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${filtered
                .map((s) => {
                  const hasDirty = ["tugas1", "kuis1", "praktik"].some(
                    (c) => Object.prototype.hasOwnProperty.call(state.dirtyGrades, `${s.id}:${c}`)
                  );
                  const renderCell = (comp) => {
                    const val = getDisplayVal(s, comp);
                    const isDirty = Object.prototype.hasOwnProperty.call(state.dirtyGrades, `${s.id}:${comp}`);
                    const num = Number(val);
                    const isInvalid = val !== "" && (Number.isNaN(num) || num < 0 || num > 100);
                    return `
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="1"
                        class="grade-input ${isInvalid ? "invalid" : isDirty ? "dirty" : ""}"
                        value="${val}"
                        oninput="onGradeInput('${s.id}', '${comp}', this.value, this)"
                        onkeydown="onGradeKeydown(event)"
                      />
                    `;
                  };

                  return `
                    <tr>
                      <td class="sticky-col">
                        <div style="font-weight:700;">${s.name}</div>
                        <div style="font-size:12px; color:var(--text-muted);">NIS: ${s.nis}</div>
                      </td>
                      <td>${renderCell("tugas1")}</td>
                      <td>${renderCell("kuis1")}</td>
                      <td>${renderCell("praktik")}</td>
                      <td><strong>${calcAvg(s)}</strong></td>
                      <td>
                        ${
                          hasDirty
                            ? `<span class="badge b-orange"><span class="ms ms-sm">pending</span><span>Belum Disimpan</span></span>`
                            : `<span class="badge b-green"><span class="ms ms-sm">check_circle</span><span>Tersimpan</span></span>`
                        }
                      </td>
                    </tr>
                  `;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      `
      }
    </div>
  `;
}

function onGradeInput(studentId, comp, val, inputEl) {
  state.dirtyGrades[`${studentId}:${comp}`] = val;
  const num = Number(val);
  const invalid = val !== "" && (Number.isNaN(num) || num < 0 || num > 100);
  inputEl.classList.toggle("invalid", invalid);
  inputEl.classList.toggle("dirty", !invalid);

  const row = inputEl.closest("tr");
  const inputs = row.querySelectorAll(".grade-input");
  const nums = Array.from(inputs)
    .map((el) => el.value)
    .filter((v) => v !== "" && !Number.isNaN(Number(v)) && Number(v) >= 0 && Number(v) <= 100)
    .map(Number);
  const avgCell = row.children[4];
  avgCell.innerHTML = `<strong>${nums.length ? (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1) : "-"}</strong>`;
}

function onGradeKeydown(e) {
  if (e.key === "Enter") {
    e.preventDefault();
    const allInputs = Array.from(document.querySelectorAll(".grade-input"));
    const idx = allInputs.indexOf(e.target);
    if (idx > -1 && idx + 1 < allInputs.length) {
      allInputs[idx + 1].focus();
      allInputs[idx + 1].select();
    }
  }
}

async function saveAllGrades() {
  const cls = getActiveClass();
  if (!cls) return;
  const invalidEls = document.querySelectorAll(".grade-input.invalid");
  if (invalidEls.length > 0) {
    showToast("Ada nilai di luar rentang 0–100. Perbaiki dulu sebelum menyimpan.", "error");
    return;
  }

  const updates = Object.entries(state.dirtyGrades).map(([key, val]) => {
    const [studentId, comp] = key.split(":");
    return {
      studentId: String(studentId),
      component: comp,
      score: val === "" ? null : Number(val)
    };
  });

  if (!updates.length) {
    showToast("Belum ada perubahan nilai untuk disimpan.", "info");
    return;
  }

  try {
    await guruApi("saveGrades", { classId: cls.id, updates });
    state.dirtyGrades = {};
    await loadGuruData(cls.id);
    showToast("Semua perubahan nilai berhasil disimpan!");
  } catch (err) {
    showToast("Gagal menyimpan nilai. Coba lagi.", "error");
    console.error(err);
  }
}

function renderStudents(cls, query) {
  const list = cls.students.filter(
    (s) => s.name.toLowerCase().includes(query) || s.nis.toLowerCase().includes(query)
  );

  return `
    <div class="student-intake-grid form-grid-2">
      <div class="panel">
        <div class="panel-title" style="margin-bottom:10px; display:flex; align-items:center; gap:8px;">
          <span class="ms" style="color:var(--blue-600);">person_add</span>
          <span>Tambah Siswa Satuan</span>
        </div>
        <form onsubmit="handleAddSingleStudent(event)">
          <div class="field">
            <label for="studentTargetClass">Tambahkan ke kelas *</label>
            <select id="studentTargetClass" onchange="changeActiveClass(this.value); switchTab('students')" required>
              ${(state.classes || []).map((item) => `<option value="${escapeOverviewText(item.id)}" ${String(item.id) === String(cls.id) ? "selected" : ""}>${escapeOverviewText(item.name)} — ${escapeOverviewText(item.subject)}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label>Nama Lengkap Siswa *</label>
            <input type="text" id="singleStudentName" placeholder="Contoh: Raka Aditya" required />
          </div>
          <div class="field">
            <label>NIS (Opsional)</label>
            <input type="text" id="singleStudentNis" placeholder="Otomatis jika dikosongkan" />
          </div>
          <p class="student-intake-help"><span class="ms ms-sm">lock</span> Akun dan password awal siswa dibuat otomatis setelah disimpan.</p>
          <button type="submit" class="btn btn-primary">
            <span class="ms ms-sm">add</span>
            <span>Tambah ke Kelas</span>
          </button>
        </form>
      </div>

      <div class="panel">
        <div class="panel-title" style="margin-bottom:10px; display:flex; align-items:center; gap:8px;">
          <span class="ms" style="color:var(--navy-800);">playlist_add</span>
          <span>Tambah Massal (Tempel Daftar Nama)</span>
        </div>
        <form onsubmit="handleBulkStudents(event)">
          <div class="field">
            <label for="bulkTargetClass">Tambahkan ke kelas *</label>
            <select id="bulkTargetClass" onchange="changeActiveClass(this.value); switchTab('students')" required>
              ${(state.classes || []).map((item) => `<option value="${escapeOverviewText(item.id)}" ${String(item.id) === String(cls.id) ? "selected" : ""}>${escapeOverviewText(item.name)} — ${escapeOverviewText(item.subject)}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label>Satu Nama per Baris</label>
            <textarea id="bulkStudentNames" placeholder="Nadia Putri&#10;Reza Pratama&#10;Sinta Maharani"></textarea>
          </div>
          <p class="student-intake-help"><span class="ms ms-sm">upload</span> Kredensial setiap siswa akan ditampilkan setelah impor.</p>
          <button type="submit" class="btn btn-navy">
            <span class="ms ms-sm">upload</span>
            <span>Impor Nama Siswa</span>
          </button>
        </form>
      </div>
    </div>

    <div class="panel">
      <div class="panel-header">
        <div>
          <div class="panel-title">Daftar Siswa — ${cls.name}</div>
          <div class="panel-sub">Total: ${cls.students.length} siswa</div>
        </div>
      </div>
      ${
        list.length === 0
          ? `<div class="empty-state"><span class="ms ms-lg">group_off</span><div>Belum ada data siswa ditampilkan.</div></div>`
          : `
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>NIS</th>
                <th>Nama Siswa</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${list
                .map(
                  (s) => `
                <tr>
                  <td>${s.nis}</td>
                  <td><strong>${s.name}</strong></td>
                  <td>${
                    s.active
                      ? `<span class="badge b-green"><span class="ms ms-sm">check_circle</span><span>Aktif</span></span>`
                      : `<span class="badge b-gray"><span class="ms ms-sm">do_not_disturb_on</span><span>Nonaktif</span></span>`
                  }</td>
                  <td>
                    <button class="btn btn-ghost btn-sm" onclick="toggleStudentStatus('${s.id}')">
                      <span class="ms ms-sm">${s.active ? "person_off" : "person_check"}</span>
                      <span>${s.active ? "Nonaktifkan" : "Aktifkan"}</span>
                    </button>
                  </td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
        </div>
      `
      }
    </div>
  `;
}

async function handleAddSingleStudent(e) {
  e.preventDefault();
  const cls = getActiveClass();
  if (!cls) return;
  const name = document.getElementById("singleStudentName").value.trim();
  const nisInput = document.getElementById("singleStudentNis").value.trim();
  if (!name) return;

  const exists = cls.students.some((s) => s.name.toLowerCase() === name.toLowerCase());
  if (exists) {
    showToast("Nama siswa sudah ada di kelas ini.", "warning");
    return;
  }

  try {
    const result = await guruApi("addStudent", { classId: cls.id, name, nis: nisInput });
    e.target.reset();
    await loadGuruData(cls.id);
    showToast(`Siswa "${name}" ditambahkan ke ${cls.name}.`);
    if (result && result.initialPassword) showStudentCredentials(result);
  } catch (err) {
    showToast("Gagal menambah siswa. Coba lagi.", "error");
    console.error(err);
  }
}

async function handleBulkStudents(e) {
  e.preventDefault();
  const cls = getActiveClass();
  if (!cls) return;
  const raw = document.getElementById("bulkStudentNames").value;
  const existing = new Set(cls.students.map((s) => s.name.toLowerCase()));
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .filter((name) => !existing.has(name.toLowerCase()));
  if (!lines.length) return;

  try {
    const result = await guruApi("addStudentsBulk", { classId: cls.id, names: lines });
    e.target.reset();
    await loadGuruData(cls.id);
    showToast(`${result && result.added ? result.added : lines.length} siswa baru berhasil ditambahkan.`);
    if (result && Array.isArray(result.credentials) && result.credentials.length) showStudentCredentials(result.credentials);
  } catch (err) {
    showToast("Gagal mengimpor siswa. Coba lagi.", "error");
    console.error(err);
  }
}

async function toggleStudentStatus(studentId) {
  const cls = getActiveClass();
  if (!cls) return;
  const student = cls.students.find((s) => String(s.id) === String(studentId));
  if (!student) return;
  try {
    await guruApi("toggleStudent", { classId: cls.id, studentId: String(studentId) });
    await loadGuruData(cls.id);
    showToast(`Status ${student.name} diperbarui.`);
  } catch (err) {
    showToast("Gagal memperbarui status siswa.", "error");
    console.error(err);
  }
}

function renderMaterials(cls) {
  const chapters = cls.materials.filter((m) => (m.contentType || "CHAPTER") === "CHAPTER");
  const chapterTree = chapters.length
    ? chapters.map((chapter) => `<div class="material-tree-group"><div class="material-tree-item"><span class="ms ms-sm">${cls.materials.some((m) => m.parentMaterialId === chapter.id) ? "expand_more" : "menu_book"}</span><span>${escapeOverviewText(chapter.title)}</span></div>${cls.materials.filter((m) => m.contentType === "SUBCHAPTER" && String(m.parentMaterialId) === String(chapter.id)).map((sub) => `<div class="material-tree-sub"><span class="ms ms-sm">article</span><span>${escapeOverviewText(sub.title)}</span></div>`).join("")}</div>`).join("")
    : `<div class="material-tree-empty">Belum ada bab. Buat bab pertama dari editor.</div>`;
  return `
    <div class="material-builder-grid">
    <aside class="panel material-structure-panel">
      <div class="material-structure-kicker">STRUKTUR MATERI</div>
      <div class="material-structure-title">${escapeOverviewText(cls.subject)} · ${escapeOverviewText(cls.name)}</div>
      <div class="material-tree">${chapterTree}</div>
      <div class="material-structure-note"><span class="ms ms-sm">info</span><span>Bab adalah materi utama; Sub bab mengikuti urutan belajar siswa.</span></div>
    </aside>
    <div class="material-editor-stack">
    <div class="panel teacher-editor">
      <div class="panel-header"><div><div class="panel-title">Tambah materi</div><div class="panel-sub">Susun artikel dan media untuk ${escapeOverviewText(cls.name)}.</div></div></div>
      <form onsubmit="handleAddMaterial(event)" class="teacher-editor-form">
        <section class="teacher-editor-section"><h2>Detail materi</h2><div class="form-grid-2">
          <div class="field"><label for="matTitle">Judul sub bab *</label><input type="text" id="matTitle" placeholder="Contoh: 4.3 Memanipulasi DOM" required /></div>
          <div class="field"><label>Kelas</label><div class="teacher-editor-readonly">${escapeOverviewText(cls.name)} · ${escapeOverviewText(cls.subject)}</div></div>
          <div class="field"><label for="matType">Jenis materi</label><select id="matType" onchange="toggleMaterialParent()"><option value="CHAPTER">Bab</option><option value="SUBCHAPTER">Sub bab</option></select></div>
          <div class="field" id="matParentField" hidden><label for="matParent">Bab induk</label><select id="matParent"><option value="">Pilih bab induk</option>${cls.materials.filter((m) => (m.contentType || "CHAPTER") === "CHAPTER").map((m) => `<option value="${escapeOverviewText(m.id)}">${escapeOverviewText(m.title)}</option>`).join("")}</select></div>
        </div></section>
        <section class="teacher-editor-section"><h2>Isi artikel</h2><div class="field"><label for="matDesc">Konten materi *</label><textarea id="matDesc" placeholder="Tuliskan artikel, langkah belajar, dan poin penting..." required></textarea></div></section>
        <section class="teacher-editor-section"><h2>Lampiran</h2><div class="form-grid-2">
          <div class="field"><label for="matPhotoUrl">Tautan foto (opsional)</label><input type="url" id="matPhotoUrl" placeholder="https://..." /></div>
          <div class="field"><label for="matPhotoFile">Pilih foto dari perangkat</label><input type="file" id="matPhotoFile" accept="image/*" /></div>
          <div class="field"><label for="matYoutube">Sematkan YouTube (opsional)</label><input type="url" id="matYoutube" placeholder="https://www.youtube.com/watch?v=..." /></div>
        </div></section>
        <div class="teacher-editor-actions"><span class="review-muted">Materi akan langsung diterbitkan untuk kelas ini.</span><button type="submit" class="btn btn-primary"><span class="ms ms-sm">publish</span><span>Terbitkan materi</span></button></div>
      </form>
    </div>

    <div class="panel">
      <div class="panel-title" style="margin-bottom:14px;">Daftar Materi Kelas ${cls.name} (${cls.materials.length})</div>
      ${
        cls.materials.length === 0
          ? `<div class="empty-state"><span class="ms ms-lg">auto_stories</span><div>Belum ada materi di kelas ini. Tambahkan materi pertama di atas.</div></div>`
          : `
        <div class="material-list material-list-editor">
          ${cls.materials
            .map((m) => {
              const ytId = extractYouTubeId(m.youtubeUrl);
              return `
                <article class="material-card material-editor-card">
                  <div class="material-card-head">
                    <div>
                      <span class="badge b-green"><span class="ms ms-sm">visibility</span><span>Published</span></span>
                      <h3>${escapeOverviewText(m.title)}</h3>
                    </div>
                    <button class="btn btn-danger-soft btn-sm" onclick="deleteMaterial('${m.id}')">
                      <span class="ms ms-sm">delete</span>
                      <span>Hapus</span>
                    </button>
                  </div>
                  <p class="material-card-description">${escapeOverviewText(m.description)}</p>
                  <div class="material-media">
                    ${m.photoUrl ? `<img src="${m.photoUrl}" alt="${escapeOverviewText(m.title)}" loading="lazy" />` : ""}
                    ${
                      ytId
                        ? `<div class="video-box"><iframe src="https://www.youtube.com/embed/${ytId}" title="${m.title}" allowfullscreen></iframe></div>`
                        : ""
                    }
                  </div>
                </article>
              `;
            })
            .join("")}
        </div>
      `
      }
    </div>
    </div>
    </div>
  `;
}

async function compactMaterialPhoto(file) {
  if (!file || !file.type.startsWith("image/") || typeof createImageBitmap !== "function") return file;
  try {
    const image = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
    return blob && blob.size < file.size ? blob : file;
  } catch (_) {
    return file;
  }
}

async function handleAddMaterial(e) {
  e.preventDefault();
  const cls = getActiveClass();
  if (!cls) return;
  const title = document.getElementById("matTitle").value.trim();
  const description = document.getElementById("matDesc").value.trim();
  const youtubeUrl = document.getElementById("matYoutube").value.trim();
  const contentType = document.getElementById("matType").value;
  const parentMaterialId = document.getElementById("matParent").value || undefined;
  const typedPhoto = document.getElementById("matPhotoUrl").value.trim();
  const fileInput = document.getElementById("matPhotoFile");

  const saveMat = async (photoUrl) => {
    try {
      await guruApi("addMaterial", {
        classId: cls.id,
        title,
        description,
        photoUrl: photoUrl || "",
        youtubeUrl
        , contentType, parentMaterialId
      });
      e.target.reset();
      await loadGuruData(cls.id);
      showToast("Materi berhasil ditambahkan!");
    } catch (err) {
      showToast("Gagal menyimpan materi. Coba lagi.", "error");
      console.error(err);
    }
  };

  if (fileInput.files && fileInput.files[0]) {
    compactMaterialPhoto(fileInput.files[0]).then((compactFile) => {
      const reader = new FileReader();
      reader.onload = () => saveMat(reader.result);
      reader.readAsDataURL(compactFile);
    });
  } else {
    saveMat(typedPhoto);
  }
}

function toggleMaterialParent() {
  const type = document.getElementById("matType");
  const field = document.getElementById("matParentField");
  if (type && field) field.hidden = type.value !== "SUBCHAPTER";
}

async function deleteMaterial(matId) {
  const cls = getActiveClass();
  if (!cls) return;
  try {
    await guruApi("deleteMaterial", { materialId: String(matId) });
    await loadGuruData(cls.id);
    showToast("Materi dihapus.", "info");
  } catch (err) {
    showToast("Gagal menghapus materi.", "error");
    console.error(err);
  }
}

function renderAssignments(cls) {
  const totalStudents = cls.students.filter((s) => s.active).length;

  return `
    <details class="panel assignment-create teacher-editor">
      <summary><span class="ms ms-sm">add</span><span>Buat tugas</span></summary>
      <form onsubmit="handleAddAssignment(event)" class="teacher-editor-form">
        <section class="teacher-editor-section"><h2>Detail tugas</h2><div class="form-grid-2">
          <div class="field"><label for="assignTitle">Judul *</label><input type="text" id="assignTitle" placeholder="Contoh: Praktik HTML & CSS Card" required /></div>
          <div class="field"><label for="assignDeadline">Tanggal tenggat *</label><input type="date" id="assignDeadline" required /></div>
        </div><div class="field"><label for="assignInstruction">Instruksi</label><textarea id="assignInstruction" placeholder="Jelaskan langkah pengerjaan tugas untuk siswa..."></textarea></div></section>
        <section class="teacher-editor-section"><h2>Hubungkan ke materi</h2><div class="field"><label for="assignMaterialId">Bab/sub bab terkait</label><select id="assignMaterialId"><option value="">Tidak dikaitkan</option>${cls.materials.map((m) => `<option value="${escapeOverviewText(m.id)}">${(m.contentType || "CHAPTER") === "SUBCHAPTER" ? "↳ " : ""}${escapeOverviewText(m.title)}</option>`).join("")}</select></div><div class="field"><label for="assignSubmissionType">Format pengumpulan</label><select id="assignSubmissionType"><option value="LINK">Tautan</option><option value="FILE">Berkas</option><option value="TEXT">Jawaban teks</option></select></div><p class="review-muted">Tugas akan muncul sebagai bagian dari materi terkait.</p></section>
        <section class="teacher-editor-section"><h2>Untuk kelas</h2><div class="teacher-editor-readonly">${escapeOverviewText(cls.name)} · ${escapeOverviewText(cls.subject)} · ${totalStudents} siswa</div></section>
        <div class="teacher-editor-actions"><span class="review-muted">Tugas akan langsung diterbitkan.</span><button type="submit" class="btn btn-primary"><span class="ms ms-sm">add_task</span><span>Tugaskan</span></button></div>
      </form>
    </details>

    <div class="panel">
      <div class="panel-header">
        <div><div class="panel-title">Tugas kelas</div><div class="panel-sub">Tugas dan progres pengumpulan siswa.</div></div>
      </div>
      ${
        cls.assignments.length === 0
          ? `<div class="empty-state"><span class="ms ms-lg">assignment_late</span><div>Belum ada tugas di kelas ini.</div></div>`
          : `
        <div class="assignment-list">
          ${cls.assignments.map((a) => {
            const submitted = Number(a.submitted || 0);
            const assigned = Math.max(0, totalStudents - submitted);
            const due = a.deadline ? new Date(`${a.deadline}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "Tanpa tenggat";
            const isPublished = a.status === "Published";
            return `<article class="assignment-row">
              <span class="assignment-icon"><span class="ms ms-sm">assignment</span></span>
              <div class="assignment-copy"><strong>${escapeOverviewText(a.title)}</strong><span>${isPublished ? `Tenggat ${due}` : "Belum diterbitkan · draf"}</span></div>
              ${isPublished ? `<div class="assignment-stats"><div><strong>${submitted}</strong><span>Diserahkan</span></div><div><strong>${assigned}</strong><span>Belum kumpul</span></div></div>` : `<span class="badge b-gray">Draf</span>`}
              <button type="button" class="btn btn-ghost btn-sm assignment-review" data-review-assignment="${escapeOverviewText(a.id)}">Periksa pengumpulan</button>
            </article>`;
          }).join("")}
        </div>
      `
      }
    </div>
  `;
}

function reviewSafeUrl(value) {
  try {
    const url = new URL(String(value || ""));
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
  } catch (_) {
    return "";
  }
}

function reviewDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
}

function renderAssignmentReview() {
  if (state.reviewLoading && !state.reviewData) {
    return `<div class="panel review-empty"><div><span class="ms ms-lg">hourglass_top</span><p>Memuat pengumpulan siswa…</p></div></div>`;
  }
  if (!state.reviewData) {
    const message = state.reviewError || "Data pengumpulan belum tersedia.";
    return `<div class="panel review-empty"><div><span class="ms ms-lg">cloud_off</span><p>${escapeOverviewText(message)}</p><a class="btn btn-primary btn-sm" href="/login?next=%2F">Masuk sebagai guru</a></div></div>`;
  }

  const data = state.reviewData;
  const students = data.students || [];
  const submitted = students.filter((student) => student.submissionId);
  const needsGrading = submitted.filter((student) => student.status !== "GRADED");
  const graded = submitted.filter((student) => student.status === "GRADED");
  const missing = students.filter((student) => !student.submissionId);
  const filtered = state.reviewFilter === "pending" ? needsGrading
    : state.reviewFilter === "graded" ? graded
      : state.reviewFilter === "missing" ? missing : students;
  const selected = students.find((student) => String(student.studentId) === String(state.reviewStudentId));
  const detail = state.reviewDetail && selected && String(state.reviewDetail.id) === String(selected.submissionId)
    ? state.reviewDetail : null;
  const initials = (name) => String(name || "S").split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase();
  const statusLabel = (student) => !student.submissionId ? "Belum kumpul" : student.status === "GRADED" ? "Dinilai" : "Perlu dinilai";
  const assignment = data.assignment || {};

  return `
    <div class="panel" style="margin-bottom:12px;">
      <button type="button" class="btn btn-ghost btn-sm review-back" data-review-back><span class="ms ms-sm">arrow_back</span><span>Kembali ke daftar tugas</span></button>
      <h2 style="font-size:18px;color:var(--navy-900);">${escapeOverviewText(assignment.title || "Tugas")}</h2>
      <p class="panel-sub">Tenggat ${reviewDate(assignment.deadline)} · ${students.length} siswa terdaftar</p>
      ${assignment.instruction ? `<p style="margin-top:10px;color:#475569;font-size:12px;white-space:pre-wrap;">${escapeOverviewText(assignment.instruction)}</p>` : ""}
    </div>
    <div class="grading-layout">
      <aside class="panel review-panel">
        <h2>Daftar siswa</h2>
        <div class="review-filter" aria-label="Filter pengumpulan">
          <button type="button" class="${state.reviewFilter === "all" ? "active" : ""}" data-review-filter="all">Semua ${students.length}</button>
          <button type="button" class="${state.reviewFilter === "pending" ? "active" : ""}" data-review-filter="pending">Perlu dinilai ${needsGrading.length}</button>
          <button type="button" class="${state.reviewFilter === "graded" ? "active" : ""}" data-review-filter="graded">Selesai ${graded.length}</button>
          <button type="button" class="${state.reviewFilter === "missing" ? "active" : ""}" data-review-filter="missing">Belum kumpul ${missing.length}</button>
        </div>
        <div class="review-roster-list">
          ${filtered.map((student) => `
            <button type="button" class="review-student ${selected && String(selected.studentId) === String(student.studentId) ? "selected" : ""}" data-review-student="${escapeOverviewText(student.studentId)}" aria-pressed="${selected && String(selected.studentId) === String(student.studentId)}">
              <span class="review-avatar">${escapeOverviewText(initials(student.studentName))}</span>
              <span class="review-student-copy"><strong>${escapeOverviewText(student.studentName)}</strong><small>${escapeOverviewText(student.studentNis || "")}</small></span>
              <span class="review-state ${!student.submissionId ? "missing" : student.status === "GRADED" ? "graded" : "submitted"}">${statusLabel(student)}</span>
            </button>`).join("") || `<div class="empty-state">Tidak ada siswa pada filter ini.</div>`}
        </div>
      </aside>

      <section class="panel review-panel review-content" aria-label="Jawaban siswa">
        ${!selected ? `<div class="review-empty">Pilih siswa untuk melihat pengumpulan.</div>`
          : !selected.submissionId ? `<div class="review-empty"><div><span class="ms ms-lg">schedule</span><p>${escapeOverviewText(selected.studentName)} belum menyerahkan tugas.</p></div></div>`
            : !detail ? `<div class="review-empty">Memuat jawaban siswa…</div>`
              : `<div><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;"><div><h2>${escapeOverviewText(detail.studentName)}</h2><p class="review-muted">NIS ${escapeOverviewText(detail.studentNis)} · Diserahkan ${reviewDate(detail.submittedAt)}</p></div><span class="badge ${typeof detail.score === "number" ? "b-green" : "b-orange"}">${typeof detail.score === "number" ? "Sudah dinilai" : "Perlu dinilai"}</span></div>
                ${detail.answerText || detail.note ? `<div class="review-answer">${escapeOverviewText(detail.answerText || detail.note)}</div>` : `<div class="review-answer">Siswa tidak menambahkan catatan jawaban.</div>`}
                ${reviewSafeUrl(detail.link) ? `<a class="review-link" href="${escapeOverviewText(reviewSafeUrl(detail.link))}" target="_blank" rel="noopener noreferrer"><span class="ms ms-sm">open_in_new</span><span>Buka tautan hasil tugas</span></a>` : ""}
                ${(detail.files || []).map((file) => {
                  const url = reviewSafeUrl(file.url);
                  if (!url) return "";
                  const imagePreview = String(file.mimeType || "").startsWith("image/") ? `<img src="${escapeOverviewText(url)}" alt="" />` : `<span class="ms ms-lg">attach_file</span>`;
                  return `<a class="review-file" href="${escapeOverviewText(url)}" target="_blank" rel="noopener noreferrer">${imagePreview}<span>${escapeOverviewText(file.fileName)}<small style="display:block;color:var(--text-muted);font-weight:500;">${(Number(file.compressedSize || 0) / 1024).toFixed(0)} KB</small></span></a>`;
                }).join("")}
              </div>`}
      </section>

      <aside class="panel review-panel grade-panel">
        <h2>Penilaian</h2>
        ${selected && selected.submissionId && detail ? (typeof detail.score === "number"
          ? `<div class="grade-result">Nilai tersimpan: ${detail.score} / 100</div>` : "") : ""}
        ${selected && selected.submissionId && detail ? `
          <form class="grade-form" onsubmit="saveSubmissionGrade(event)">
            <div class="field"><label for="reviewScore">Nilai (0–100)</label><input id="reviewScore" type="number" min="0" max="100" step="0.01" value="${typeof detail.score === "number" ? detail.score : ""}" required /></div>
            <div class="field"><label for="reviewFeedback">Komentar pribadi</label><textarea id="reviewFeedback" maxlength="2000" placeholder="Tulis masukan untuk siswa ini">${escapeOverviewText(detail.feedback || "")}</textarea><small class="review-muted">Hanya terlihat oleh siswa ini.</small></div>
            <button class="btn btn-primary" type="submit"><span class="ms ms-sm">send</span><span>${typeof detail.score === "number" ? "Perbarui dan kembalikan" : "Simpan nilai dan kembalikan"}</span></button>
          </form>` : `<p class="review-muted">Nilai dan umpan balik tersedia setelah siswa mengumpulkan tugas.</p>`}
      </aside>
    </div>`;
}

async function openAssignmentReview(assignmentId) {
  state.reviewAssignmentId = assignmentId;
  state.reviewData = null;
  state.reviewDetail = null;
  state.reviewStudentId = null;
  state.reviewFilter = "all";
  state.reviewError = "";
  state.reviewLoading = true;
  renderCurrentTab();
  try {
    const response = await fetch(`/api/guru/submissions?assignmentId=${encodeURIComponent(assignmentId)}`, { cache: "no-store" });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || "Gagal memuat pengumpulan");
    if (String(state.reviewAssignmentId) !== String(assignmentId)) return;
    state.reviewData = body;
    const first = (body.students || []).find((student) => student.submissionId) || (body.students || [])[0];
    state.reviewStudentId = first ? first.studentId : null;
    state.reviewLoading = false;
    if (first && first.submissionId) await loadSubmissionReview(first.submissionId, first.studentId);
    else renderCurrentTab();
  } catch (error) {
    state.reviewLoading = false;
    state.reviewError = error instanceof Error ? error.message : "Gagal memuat pengumpulan";
    renderCurrentTab();
  }
}

async function loadSubmissionReview(submissionId, studentId) {
  state.reviewStudentId = studentId;
  state.reviewDetail = null;
  renderCurrentTab();
  try {
    const response = await fetch(`/api/guru/submissions?submissionId=${encodeURIComponent(submissionId)}`, { cache: "no-store" });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || "Gagal membuka jawaban siswa");
    if (String(state.reviewStudentId) !== String(studentId)) return;
    state.reviewDetail = body.submission;
  } catch (error) {
    state.reviewError = error instanceof Error ? error.message : "Gagal membuka jawaban siswa";
    showToast(state.reviewError, "error");
  }
  renderCurrentTab();
}

function setReviewFilter(filter) {
  state.reviewFilter = filter;
  renderCurrentTab();
}

async function saveSubmissionGrade(event) {
  event.preventDefault();
  if (!state.reviewDetail) return;
  const score = Number(document.getElementById("reviewScore").value);
  const feedback = document.getElementById("reviewFeedback").value.trim();
  if (!Number.isFinite(score) || score < 0 || score > 100) {
    showToast("Nilai harus berada pada rentang 0–100.", "error");
    return;
  }
  try {
    const response = await fetch("/api/guru/submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "grade", submissionId: state.reviewDetail.id, score, feedback }),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || "Nilai gagal disimpan");
    state.reviewDetail = { ...state.reviewDetail, score: body.result.score, feedback, gradedAt: body.result.gradedAt };
    state.reviewData.students = state.reviewData.students.map((student) => String(student.submissionId) === String(state.reviewDetail.id)
      ? { ...student, score: body.result.score, feedback, status: "GRADED" }
      : student);
    renderCurrentTab();
    showToast("Nilai dan umpan balik tersimpan di Convex.");
  } catch (error) {
    showToast(error instanceof Error ? error.message : "Nilai gagal disimpan", "error");
  }
}

async function handleAddAssignment(e) {
  e.preventDefault();
  const cls = getActiveClass();
  if (!cls) return;
  const title = document.getElementById("assignTitle").value.trim();
  const deadline = document.getElementById("assignDeadline").value;
  const instruction = document.getElementById("assignInstruction").value.trim();
  const submissionType = document.getElementById("assignSubmissionType").value;
  const materialId = document.getElementById("assignMaterialId").value || undefined;
  if (!title || !deadline) return;

  try {
    await guruApi("addAssignment", { classId: cls.id, title, deadline, instruction, submissionType, materialId });
    e.target.reset();
    await loadGuruData(cls.id);
    showToast("Tugas baru ditambahkan!");
  } catch (err) {
    showToast("Gagal menambah tugas. Coba lagi.", "error");
    console.error(err);
  }
}

function renderQuizzes(cls) {
  return `
    <div class="panel teacher-editor">
      <div class="panel-header"><div><div class="panel-title">Quiz kelas</div><div class="panel-sub">Quiz tersimpan di Convex dan langsung tampil untuk siswa kelas ini.</div></div></div>
      <form onsubmit="handleAddQuiz(event)" class="teacher-editor-form">
        <section class="teacher-editor-section"><h2>Detail quiz</h2><div class="form-grid-2">
          <div class="field"><label for="quizTitle">Judul quiz *</label><input id="quizTitle" required placeholder="Contoh: Quiz Dasar HTML" /></div>
          <div class="field"><label for="quizDescription">Deskripsi</label><input id="quizDescription" placeholder="Petunjuk singkat untuk siswa" /></div>
        </div></section>
        <section class="teacher-editor-section"><div class="field"><label for="quizMaterialId">Bab/sub bab terkait</label><select id="quizMaterialId"><option value="">Tidak dikaitkan</option>${cls.materials.map((m) => `<option value="${escapeOverviewText(m.id)}">${(m.contentType || "CHAPTER") === "SUBCHAPTER" ? "↳ " : ""}${escapeOverviewText(m.title)}</option>`).join("")}</select></div><div class="card-head"><h2>Daftar soal</h2><button type="button" class="btn btn-ghost btn-sm" onclick="addQuizQuestionEditor()"><span class="ms ms-sm">add</span><span>Tambah soal</span></button></div>
          <div id="quizQuestionEditors"><div class="quiz-question-editor" data-question-index="0"><div class="card-head"><strong>Soal 1</strong></div><div class="field"><label>Pertanyaan *</label><textarea class="quiz-prompt" required placeholder="Tulis pertanyaan..."></textarea></div><div class="form-grid-2"><div class="field"><label>Opsi A *</label><input class="quiz-option-a" required /></div><div class="field"><label>Opsi B *</label><input class="quiz-option-b" required /></div><div class="field"><label>Opsi C</label><input class="quiz-option-c" /></div><div class="field"><label>Jawaban benar</label><select class="quiz-correct"><option value="0">Opsi A</option><option value="1">Opsi B</option><option value="2">Opsi C</option></select></div></div></div></div>
        </section>
        <div class="teacher-editor-actions"><span class="review-muted">Quiz diterbitkan untuk ${escapeOverviewText(cls.name)}.</span><button type="submit" class="btn btn-purple"><span class="ms ms-sm">quiz</span><span>Simpan quiz</span></button></div>
      </form>
    </div>
    <div class="panel"><div class="panel-header"><div><div class="panel-title">Quiz tersimpan</div><div class="panel-sub">${(cls.quizzes || []).length} quiz aktif</div></div></div>${(cls.quizzes || []).length ? `<div class="assignment-list">${cls.quizzes.map((q) => `<article class="assignment-row"><span class="assignment-icon"><span class="ms ms-sm">quiz</span></span><div class="assignment-copy"><strong>${escapeOverviewText(q.title)}</strong><span>${escapeOverviewText(q.description || "Quiz kelas")} · ${q.questionCount || q.questions?.length || 0} soal</span></div><span class="badge b-green">Terbit</span></article>`).join("")}</div>` : `<div class="empty-state">Belum ada quiz di kelas ini.</div>`}</div>
  `;
}

function addQuizQuestionEditor() {
  const container = document.getElementById("quizQuestionEditors");
  if (!container || container.children.length >= 50) return;
  const index = container.children.length;
  const wrapper = document.createElement("div");
  wrapper.className = "quiz-question-editor";
  wrapper.dataset.questionIndex = String(index);
  wrapper.innerHTML = `<div class="card-head"><strong>Soal ${index + 1}</strong><button type="button" class="btn btn-danger btn-sm" onclick="this.closest('.quiz-question-editor').remove()">Hapus</button></div><div class="field"><label>Pertanyaan *</label><textarea class="quiz-prompt" required placeholder="Tulis pertanyaan..."></textarea></div><div class="form-grid-2"><div class="field"><label>Opsi A *</label><input class="quiz-option-a" required /></div><div class="field"><label>Opsi B *</label><input class="quiz-option-b" required /></div><div class="field"><label>Opsi C</label><input class="quiz-option-c" /></div><div class="field"><label>Jawaban benar</label><select class="quiz-correct"><option value="0">Opsi A</option><option value="1">Opsi B</option><option value="2">Opsi C</option></select></div></div>`;
  container.appendChild(wrapper);
}

async function handleAddQuiz(e) {
  e.preventDefault();
  const cls = getActiveClass();
  if (!cls) return;
  const title = document.getElementById("quizTitle").value.trim();
  const description = document.getElementById("quizDescription").value.trim();
  const materialId = document.getElementById("quizMaterialId").value || undefined;
  const questions = Array.from(document.querySelectorAll("#quizQuestionEditors .quiz-question-editor")).map((editor, index) => {
    const prompt = editor.querySelector(".quiz-prompt").value.trim();
    const options = [".quiz-option-a", ".quiz-option-b", ".quiz-option-c"].map((selector) => editor.querySelector(selector).value.trim()).filter(Boolean);
    return { id: `q-${Date.now()}-${index}`, prompt, options, correctIndex: Number(editor.querySelector(".quiz-correct").value) };
  });
  if (!title || !questions.length || questions.some((question) => !question.prompt || question.options.length < 2 || question.correctIndex >= question.options.length)) return;
  try {
    await guruApi("addQuiz", { classId: cls.id, title, description, questions, materialId });
    e.target.reset();
    await loadGuruData(cls.id);
    showToast("Quiz berhasil disimpan dan diterbitkan.");
  } catch (err) {
    showToast("Gagal menyimpan quiz. Coba lagi.", "error");
    console.error(err);
  }
}

function renderCurrentTab() {
  const cls = getActiveClass();
  const searchEl = document.getElementById("searchInput");
  const query = searchEl ? searchEl.value.trim().toLowerCase() : "";
  const main = document.getElementById("tabContent");
  if (!main) return;

  if (!state.ready) {
    main.innerHTML = `<div class="panel"><div class="empty-state"><span class="ms ms-lg">hourglass_top</span><div>Memuat data dari database...</div></div></div>`;
    return;
  }

  if (!cls) {
    main.innerHTML = `<div class="panel">
      <div class="empty-state">
        <span class="ms ms-lg">class</span>
        <div>Belum ada kelas. Klik <strong>Tambah Kelas</strong> untuk memulai.</div>
        <button class="btn btn-primary" onclick="openModal('classModal')"><span class="ms ms-sm">add</span><span>Tambah Kelas</span></button>
      </div>
    </div>`;
    return;
  }

  const showingReview = state.activeTab === "assignments" && Boolean(state.reviewAssignmentId);
  const tabNames = { materials: "Struktur materi", students: "Siswa", assignments: showingReview ? "Periksa pengumpulan" : "Tugas kelas", grades: "Laporan nilai", quiz: "Quiz kelas" };
  const classTabs = state.activeTab === "overview" ? "" : `
    <nav class="class-tabs" aria-label="Bagian kelas" role="tablist">
      <button class="class-tab ${state.activeTab === "materials" ? "active" : ""}" data-tab="materials" role="tab" aria-selected="${state.activeTab === "materials"}" onclick="switchTab('materials')">Struktur materi</button>
      <button class="class-tab ${state.activeTab === "students" ? "active" : ""}" data-tab="students" role="tab" aria-selected="${state.activeTab === "students"}" onclick="switchTab('students')">Siswa</button>
      <button class="class-tab ${state.activeTab === "assignments" ? "active" : ""}" data-tab="assignments" role="tab" aria-selected="${state.activeTab === "assignments"}" onclick="switchTab('assignments')">Tugas</button>
      <button class="class-tab ${state.activeTab === "quiz" ? "active" : ""}" data-tab="quiz" role="tab" aria-selected="${state.activeTab === "quiz"}" onclick="switchTab('quiz')">Quiz</button>
      <button class="class-tab ${state.activeTab === "grades" ? "active" : ""}" data-tab="grades" role="tab" aria-selected="${state.activeTab === "grades"}" onclick="switchTab('grades')">Nilai</button>
    </nav>
    <header class="teacher-page-heading"><div><h1>${tabNames[state.activeTab]}</h1><p>${escapeOverviewText(cls.name)} · ${escapeOverviewText(cls.subject)} · ${cls.students.filter((student) => student.active).length} siswa</p></div>${state.activeTab === "assignments" && !showingReview ? `<button class="btn btn-primary" onclick="document.querySelector('.assignment-create').open=true;document.querySelector('.assignment-create').scrollIntoView({behavior:'smooth',block:'start'})"><span class="ms ms-sm">add</span><span>Buat tugas</span></button>` : ""}</header>
  `;
  let html = "";
  if (state.activeTab === "overview") {
    html = renderOverview();
  } else if (state.activeTab === "grades") {
    html = renderGrades(cls, query);
  } else if (state.activeTab === "students") {
    html = renderStudents(cls, query);
  } else if (state.activeTab === "materials") {
    html = renderMaterials(cls);
  } else if (state.activeTab === "assignments") {
    html = showingReview ? renderAssignmentReview() : renderAssignments(cls);
  } else if (state.activeTab === "quiz") {
    html = renderQuizzes(cls);
  }

  main.innerHTML = `<div class="tab-animate">${classTabs}${html}</div>`;
  main.querySelectorAll("[data-open-class]").forEach((card) => {
    card.addEventListener("click", () => {
      changeActiveClass(card.getAttribute("data-open-class"));
      switchTab("materials");
    });
  });
  main.querySelectorAll("[data-review-assignment]").forEach((button) => {
    button.addEventListener("click", () => openAssignmentReview(button.getAttribute("data-review-assignment")));
  });
  const reviewBack = main.querySelector("[data-review-back]");
  if (reviewBack) reviewBack.addEventListener("click", () => {
    state.reviewAssignmentId = null;
    state.reviewData = null;
    state.reviewDetail = null;
    renderCurrentTab();
  });
  main.querySelectorAll("[data-review-student]").forEach((button) => {
    button.addEventListener("click", () => {
      const row = (state.reviewData?.students || []).find((student) => String(student.studentId) === String(button.getAttribute("data-review-student")));
      if (!row) return;
      if (row.submissionId) loadSubmissionReview(row.submissionId, row.studentId);
      else {
        state.reviewStudentId = row.studentId;
        state.reviewDetail = null;
        renderCurrentTab();
      }
    });
  });
  main.querySelectorAll("[data-review-filter]").forEach((button) => {
    button.addEventListener("click", () => setReviewFilter(button.getAttribute("data-review-filter")));
  });
}

// Muat data awal dari database.
var searchInput = document.getElementById("searchInput");
if (searchInput) searchInput.addEventListener("input", scheduleTeacherSearch);

loadGuruData().catch(function (err) {
  console.error(err);
  const main = document.getElementById("tabContent");
  if (main) {
    main.innerHTML = `<div class="panel"><div class="empty-state"><span class="ms ms-lg">cloud_off</span><div>Gagal memuat data. Pastikan database Docker berjalan.</div></div></div>`;
  }
});
