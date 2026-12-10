// State aplikasi guru. Data dimuat dari API (PostgreSQL via Docker).
var state = {
  activeTab: "overview",
  activeClassId: null,
  classes: [],
  dirtyGrades: {},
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

async function loadGuruData(preferredClassId) {
  const res = await fetch("/api/guru/data", { cache: "no-store" });
  if (!res.ok) throw new Error("Gagal memuat data guru");
  const data = await res.json();
  state.classes = data.classes || [];
  state.ready = true;
  const want = preferredClassId !== undefined ? preferredClassId : state.activeClassId;
  const found = state.classes.find((c) => String(c.id) === String(want));
  state.activeClassId = found ? found.id : state.classes[0] ? state.classes[0].id : null;
  syncHeader();
  renderCurrentTab();
}

function isEditingField() {
  const el = document.activeElement;
  if (!el) return false;
  const tag = (el.tagName || "").toUpperCase();
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

// Polling ringan agar data guru ikut ter-update (mis. jumlah pengumpulan).
setInterval(function () {
  if (!state.ready) return;
  if (Object.keys(state.dirtyGrades).length) return;
  if (isEditingField()) return;
  loadGuruData().catch(function () {});
}, 5000);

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
  syncHeader();
  renderCurrentTab();
}

function switchTab(tabName) {
  state.activeTab = tabName;
  document.querySelectorAll(".nav-item, .gnav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tabName);
  });
  renderCurrentTab();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function syncHeader() {
  const cls = getActiveClass();
  const selector = document.getElementById("classSelector");
  if (!selector) return;

  selector.innerHTML = state.classes
    .map((c) => `<option value="${c.id}" ${cls && String(c.id) === String(cls.id) ? "selected" : ""}>${c.name} — ${c.subject}</option>`)
    .join("");

  document.getElementById("pillStudents").textContent = cls ? computeClassStats(cls).totalStudents : 0;
  document.getElementById("pillMaterials").textContent = cls ? cls.materials.length : 0;
  document.getElementById("pillAssignments").textContent = cls ? cls.assignments.length : 0;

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

function renderOverview(cls, stats) {
  return `
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-top">
          <div class="kpi-label">Siswa Aktif</div>
          <div class="kpi-icon"><span class="ms ms-fill">groups</span></div>
        </div>
        <div class="kpi-value">${stats.totalStudents}</div>
        <div class="kpi-hint">Di kelas ${cls.name}</div>
      </div>
      <div class="kpi-card green">
        <div class="kpi-top">
          <div class="kpi-label">Tugas Published</div>
          <div class="kpi-icon"><span class="ms ms-fill">task_alt</span></div>
        </div>
        <div class="kpi-value">${stats.publishedTasks}</div>
        <div class="kpi-hint">Total ${cls.assignments.length} tugas dibuat</div>
      </div>
      <div class="kpi-card orange">
        <div class="kpi-top">
          <div class="kpi-label">Lewat Tenggat</div>
          <div class="kpi-icon"><span class="ms ms-fill">schedule</span></div>
        </div>
        <div class="kpi-value">${stats.overdueTasks}</div>
        <div class="kpi-hint">Perlu cek pengumpulan</div>
      </div>
      <div class="kpi-card purple">
        <div class="kpi-top">
          <div class="kpi-label">Kelengkapan Nilai</div>
          <div class="kpi-icon"><span class="ms ms-fill">monitoring</span></div>
        </div>
        <div class="kpi-value">${stats.completionPct}%</div>
        <div class="kpi-hint">Dari seluruh komponen nilai</div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-header">
        <div>
          <div class="panel-title">Ringkasan Kelas ${cls.name} — ${cls.subject}</div>
          <div class="panel-sub">${cls.term}</div>
        </div>
        <button class="btn btn-primary btn-sm" onclick="switchTab('grades')">
          <span class="ms ms-sm">arrow_forward</span>
          <span>Buka Input Nilai</span>
        </button>
      </div>
      <div style="display:flex; justify-content:space-between; font-size:13px; font-weight:700;">
        <span>Progres Input Nilai</span>
        <span>${stats.completionPct}%</span>
      </div>
      <div class="progress-track">
        <div class="progress-fill" style="width:${stats.completionPct}%"></div>
      </div>
      <div style="font-size:12px; color:var(--text-muted);">
        ${stats.totalStudents === 0 ? "Belum ada siswa di kelas ini. Tambahkan siswa di menu Daftar Siswa." : "Data terhitung otomatis dan aman dari pembagian nol."}
      </div>
    </div>

    <div class="panel">
      <div class="panel-title" style="margin-bottom:14px;">Akses Cepat</div>
      <div class="quick-grid">
        <div class="quick-card" onclick="switchTab('students')">
          <div class="quick-top">
            <div class="quick-icon-wrap"><span class="ms">group_add</span></div>
            <span class="ms quick-arrow">arrow_forward</span>
          </div>
          <div style="font-weight:700; color:var(--navy-900); margin-top:12px;">Daftar Siswa</div>
          <div style="font-size:13px; color:var(--text-muted); margin-top:4px;">Tambah satuan atau massal, edit, dan atur status siswa.</div>
        </div>
        <div class="quick-card" onclick="switchTab('materials')">
          <div class="quick-top">
            <div class="quick-icon-wrap" style="background:var(--purple-50); color:var(--purple-600);"><span class="ms">video_library</span></div>
            <span class="ms quick-arrow">arrow_forward</span>
          </div>
          <div style="font-weight:700; color:var(--navy-900); margin-top:12px;">Materi (Foto & YT)</div>
          <div style="font-size:13px; color:var(--text-muted); margin-top:4px;">Buat materi dengan judul, deskripsi, foto, dan video YouTube.</div>
        </div>
        <div class="quick-card" onclick="switchTab('assignments')">
          <div class="quick-top">
            <div class="quick-icon-wrap" style="background:var(--green-50); color:var(--green-600);"><span class="ms">fact_check</span></div>
            <span class="ms quick-arrow">arrow_forward</span>
          </div>
          <div style="font-weight:700; color:var(--navy-900); margin-top:12px;">Tugas & Pengumpulan</div>
          <div style="font-size:13px; color:var(--text-muted); margin-top:4px;">Buat tugas baru dan pantau progres pengumpulan siswa.</div>
        </div>
      </div>
    </div>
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
      studentId: Number(studentId),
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
    <div class="form-grid-2">
      <div class="panel">
        <div class="panel-title" style="margin-bottom:10px; display:flex; align-items:center; gap:8px;">
          <span class="ms" style="color:var(--blue-600);">person_add</span>
          <span>Tambah Siswa Satuan</span>
        </div>
        <form onsubmit="handleAddSingleStudent(event)">
          <div class="field">
            <label>Nama Lengkap Siswa *</label>
            <input type="text" id="singleStudentName" placeholder="Contoh: Raka Aditya" required />
          </div>
          <div class="field">
            <label>NIS (Opsional)</label>
            <input type="text" id="singleStudentNis" placeholder="Otomatis jika dikosongkan" />
          </div>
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
            <label>Satu Nama per Baris</label>
            <textarea id="bulkStudentNames" placeholder="Nadia Putri&#10;Reza Pratama&#10;Sinta Maharani"></textarea>
          </div>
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
    await guruApi("addStudent", { classId: cls.id, name, nis: nisInput });
    e.target.reset();
    await loadGuruData(cls.id);
    showToast(`Siswa "${name}" ditambahkan ke ${cls.name}.`);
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
    await guruApi("toggleStudent", { classId: cls.id, studentId: Number(studentId) });
    await loadGuruData(cls.id);
    showToast(`Status ${student.name} diperbarui.`);
  } catch (err) {
    showToast("Gagal memperbarui status siswa.", "error");
    console.error(err);
  }
}

function renderMaterials(cls) {
  return `
    <div class="panel">
      <div class="panel-header">
        <div>
          <div class="panel-title">Tambah Materi Pembelajaran</div>
          <div class="panel-sub">Lengkapi dengan judul, deskripsi, foto (URL/upload), dan link video YouTube</div>
        </div>
      </div>

      <form onsubmit="handleAddMaterial(event)">
        <div class="form-grid-2">
          <div class="field">
            <label>Judul Materi *</label>
            <input type="text" id="matTitle" placeholder="Contoh: Struktur Data Array" required />
          </div>
          <div class="field">
            <label>Link Video YouTube (Opsional)</label>
            <input type="url" id="matYoutube" placeholder="https://www.youtube.com/watch?v=..." />
          </div>
        </div>

        <div class="form-grid-2">
          <div class="field">
            <label>URL Foto / Ilustrasi (Opsional)</label>
            <input type="url" id="matPhotoUrl" placeholder="https://... (atau pilih file gambar di sebelah)" />
          </div>
          <div class="field">
            <label>Upload Foto dari Perangkat (Opsional)</label>
            <input type="file" id="matPhotoFile" accept="image/*" />
          </div>
        </div>

        <div class="field">
          <label>Deskripsi Materi *</label>
          <textarea id="matDesc" placeholder="Tuliskan penjelasan materi, poin penting, atau panduan belajar..." required></textarea>
        </div>

        <button type="submit" class="btn btn-purple">
          <span class="ms ms-sm">publish</span>
          <span>Publikasikan Materi</span>
        </button>
      </form>
    </div>

    <div class="panel">
      <div class="panel-title" style="margin-bottom:14px;">Daftar Materi Kelas ${cls.name} (${cls.materials.length})</div>
      ${
        cls.materials.length === 0
          ? `<div class="empty-state"><span class="ms ms-lg">auto_stories</span><div>Belum ada materi di kelas ini. Tambahkan materi pertama di atas.</div></div>`
          : `
        <div class="material-list">
          ${cls.materials
            .map((m) => {
              const ytId = extractYouTubeId(m.youtubeUrl);
              return `
                <div class="material-card">
                  <div style="display:flex; justify-content:space-between; align-items:start; gap:10px;">
                    <div>
                      <span class="badge b-green"><span class="ms ms-sm">visibility</span><span>Published</span></span>
                      <h3 style="margin-top:8px; font-size:17px; color:var(--navy-900);">${m.title}</h3>
                    </div>
                    <button class="btn btn-danger-soft btn-sm" onclick="deleteMaterial('${m.id}')">
                      <span class="ms ms-sm">delete</span>
                      <span>Hapus</span>
                    </button>
                  </div>
                  <p style="margin-top:8px; font-size:14px; color:var(--text-main);">${m.description}</p>
                  <div class="material-media">
                    ${m.photoUrl ? `<img src="${m.photoUrl}" alt="${m.title}" />` : ""}
                    ${
                      ytId
                        ? `<div class="video-box"><iframe src="https://www.youtube.com/embed/${ytId}" title="${m.title}" allowfullscreen></iframe></div>`
                        : ""
                    }
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
      `
      }
    </div>
  `;
}

async function handleAddMaterial(e) {
  e.preventDefault();
  const cls = getActiveClass();
  if (!cls) return;
  const title = document.getElementById("matTitle").value.trim();
  const description = document.getElementById("matDesc").value.trim();
  const youtubeUrl = document.getElementById("matYoutube").value.trim();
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
    const reader = new FileReader();
    reader.onload = () => saveMat(reader.result);
    reader.readAsDataURL(fileInput.files[0]);
  } else {
    saveMat(typedPhoto);
  }
}

async function deleteMaterial(matId) {
  const cls = getActiveClass();
  if (!cls) return;
  try {
    await guruApi("deleteMaterial", { materialId: Number(matId) });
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
    <div class="panel">
      <div class="panel-title" style="margin-bottom:12px;">Buat Tugas Baru</div>
      <form onsubmit="handleAddAssignment(event)">
        <div class="form-grid-2">
          <div class="field">
            <label>Judul Tugas *</label>
            <input type="text" id="assignTitle" placeholder="Contoh: Praktik HTML & CSS Card" required />
          </div>
          <div class="field">
            <label>Tenggat Waktu (Deadline) *</label>
            <input type="date" id="assignDeadline" required />
          </div>
        </div>
        <div class="field">
          <label>Instruksi Tugas</label>
          <textarea id="assignInstruction" placeholder="Jelaskan langkah pengerjaan tugas untuk siswa..."></textarea>
        </div>
        <button type="submit" class="btn btn-primary">
          <span class="ms ms-sm">add_task</span>
          <span>Simpan Tugas</span>
        </button>
      </form>
    </div>

    <div class="panel">
      <div class="panel-title" style="margin-bottom:12px;">Daftar Tugas — ${cls.name}</div>
      ${
        cls.assignments.length === 0
          ? `<div class="empty-state"><span class="ms ms-lg">assignment_late</span><div>Belum ada tugas di kelas ini.</div></div>`
          : `
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Judul Tugas</th>
                <th>Deadline</th>
                <th>Pengumpulan</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${cls.assignments
                .map((a) => {
                  const pct = totalStudents > 0 ? Math.min(100, Math.round((a.submitted / totalStudents) * 100)) : 0;
                  return `
                    <tr>
                      <td><strong>${a.title}</strong></td>
                      <td>${a.deadline}</td>
                      <td style="min-width:175px;">
                        <div style="font-size:12px; font-weight:700;">${a.submitted}/${totalStudents} siswa (${pct}%)</div>
                        <div class="progress-track" style="height:8px; margin:5px 0 0;">
                          <div class="progress-fill" style="width:${pct}%"></div>
                        </div>
                      </td>
                      <td>
                        <button class="btn btn-ghost btn-sm" onclick="switchTab('grades')">
                          <span class="ms ms-sm">grade</span>
                          <span>Beri Nilai</span>
                        </button>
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

async function handleAddAssignment(e) {
  e.preventDefault();
  const cls = getActiveClass();
  if (!cls) return;
  const title = document.getElementById("assignTitle").value.trim();
  const deadline = document.getElementById("assignDeadline").value;
  const instruction = document.getElementById("assignInstruction").value.trim();
  if (!title || !deadline) return;

  try {
    await guruApi("addAssignment", { classId: cls.id, title, deadline, instruction });
    e.target.reset();
    await loadGuruData(cls.id);
    showToast("Tugas baru ditambahkan!");
  } catch (err) {
    showToast("Gagal menambah tugas. Coba lagi.", "error");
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

  const stats = computeClassStats(cls);
  let html = "";
  if (state.activeTab === "overview") {
    html = renderOverview(cls, stats);
  } else if (state.activeTab === "grades") {
    html = renderGrades(cls, query);
  } else if (state.activeTab === "students") {
    html = renderStudents(cls, query);
  } else if (state.activeTab === "materials") {
    html = renderMaterials(cls);
  } else if (state.activeTab === "assignments") {
    html = renderAssignments(cls);
  }

  main.innerHTML = `<div class="tab-animate">${html}</div>`;
}

// Muat data awal dari database.
loadGuruData().catch(function (err) {
  console.error(err);
  const main = document.getElementById("tabContent");
  if (main) {
    main.innerHTML = `<div class="panel"><div class="empty-state"><span class="ms ms-lg">cloud_off</span><div>Gagal memuat data. Pastikan database Docker berjalan.</div></div></div>`;
  }
});
