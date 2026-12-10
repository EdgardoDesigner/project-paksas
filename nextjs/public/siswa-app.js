// State aplikasi siswa. Data dimuat dari API (PostgreSQL via Docker).
var state = {
  activeTab: "belajar",
  activeClassId: null,
  completedMaterials: {},
  notes: {},
  submissions: {},
  classes: [],
  student: null,
  ready: false
};

async function siswaApi(action, payload) {
  const res = await fetch("/api/siswa/action", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, payload })
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Gagal menyimpan data");
  return json.result;
}

function updateStudentIdentity() {
  if (!state.student) return;
  const first = (state.student.name || "").split(" ")[0];
  const greeting = document.getElementById("heroGreeting");
  if (greeting) greeting.textContent = `Halo, ${first}! Yuk lanjutkan belajarmu.`;
  const nameEl = document.getElementById("studentName");
  if (nameEl) nameEl.textContent = state.student.name;
}

async function loadSiswaData(preferredClassId) {
  const res = await fetch("/api/siswa/data", { cache: "no-store" });
  if (!res.ok) throw new Error("Gagal memuat data siswa");
  const data = await res.json();

  state.student = data.student;
  state.classes = data.classes || [];
  state.completedMaterials = {};
  state.notes = {};
  state.submissions = {};

  state.classes.forEach((c) => {
    (c.materials || []).forEach((m) => {
      if (m.isCompleted) state.completedMaterials[m.id] = true;
      if (m.note) state.notes[m.id] = m.note;
    });
    (c.assignments || []).forEach((a) => {
      if (a.submission) state.submissions[a.id] = a.submission;
    });
  });

  state.ready = true;
  const want = preferredClassId !== undefined ? preferredClassId : state.activeClassId;
  const found = state.classes.find((c) => String(c.id) === String(want));
  state.activeClassId = found ? found.id : state.classes[0] ? state.classes[0].id : null;

  updateStudentIdentity();
  syncAll();
  renderView();
}

function isEditingField() {
  const el = document.activeElement;
  if (!el) return false;
  const tag = (el.tagName || "").toUpperCase();
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

// Polling ringan: perubahan dari guru (materi/tugas/nilai) muncul otomatis.
setInterval(function () {
  if (!state.ready) return;
  if (isEditingField()) return;
  loadSiswaData().catch(function () {});
}, 5000);

function getClass() {
  return state.classes.find((c) => String(c.id) === String(state.activeClassId)) || state.classes[0] || null;
}

function extractYT(url) {
  if (!url) return "";
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return m ? m[1] : "";
}

function showToast(msg, icon = "check_circle") {
  const el = document.getElementById("toast");
  document.getElementById("toastIcon").textContent = icon;
  document.getElementById("toastMsg").textContent = msg;
  el.classList.add("show");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => el.classList.remove("show"), 2500);
}

function changeClass(id) {
  state.activeClassId = id;
  syncAll();
  renderView();
}

function switchTab(tab) {
  state.activeTab = tab;
  document.querySelectorAll(".desk-tab, .bottom-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tab);
  });
  renderView();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function calcProgress(cls) {
  const totalM = cls.materials.length;
  const doneM = cls.materials.filter((m) => !!state.completedMaterials[m.id]).length;
  const pct = totalM > 0 ? Math.round((doneM / totalM) * 100) : 0;
  return { totalM, doneM, pct };
}

function syncAll() {
  const cls = getClass();
  const sel = document.getElementById("classSelect");
  if (!sel) return;

  sel.innerHTML = state.classes
    .map((c) => `<option value="${c.id}" ${cls && String(c.id) === String(cls.id) ? "selected" : ""}>${c.name} — ${c.subject}</option>`)
    .join("");

  document.getElementById("deskCntMateri").textContent = cls ? cls.materials.length : 0;
  document.getElementById("deskCntTugas").textContent = cls ? cls.assignments.length : 0;
  document.getElementById("mobCntTugas").textContent = cls ? cls.assignments.length : 0;

  if (!cls) {
    document.getElementById("heroClassInfo").textContent = "Belum ada kelas";
    document.getElementById("heroProgressPct").textContent = "0%";
    document.getElementById("heroProgressBar").style.width = "0%";
    document.getElementById("heroProgressDetail").textContent = "Belum ada materi";
    return;
  }

  document.getElementById("heroClassInfo").textContent = `${cls.name} • ${cls.subject} • Guru: ${cls.teacher}`;
  const prog = calcProgress(cls);
  document.getElementById("heroProgressPct").textContent = `${prog.pct}%`;
  document.getElementById("heroProgressBar").style.width = `${prog.pct}%`;
  document.getElementById("heroProgressDetail").textContent =
    prog.totalM === 0
      ? "Belum ada materi di kelas ini"
      : `${prog.doneM} dari ${prog.totalM} materi selesai`;
}

async function toggleMaterialDone(matId) {
  const cls = getClass();
  if (!cls) return;
  const next = !state.completedMaterials[matId];
  state.completedMaterials[matId] = next;
  syncAll();
  renderView();

  try {
    await siswaApi("saveProgress", {
      materialId: Number(matId),
      completed: next,
      note: state.notes[matId] || ""
    });
    showToast(next ? "Materi ditandai selesai!" : "Status selesai dilepas.", "task_alt");
  } catch (err) {
    state.completedMaterials[matId] = !next;
    syncAll();
    renderView();
    showToast("Gagal menyimpan progres. Coba lagi.", "error");
    console.error(err);
  }
}

async function saveNote(matId) {
  const el = document.getElementById(`note-${matId}`);
  if (!el) return;
  const note = el.value.trim();
  try {
    await siswaApi("saveProgress", {
      materialId: Number(matId),
      completed: !!state.completedMaterials[matId],
      note
    });
    state.notes[matId] = note;
    showToast("Catatan belajarmu tersimpan!", "edit_note");
  } catch (err) {
    showToast("Gagal menyimpan catatan. Coba lagi.", "error");
    console.error(err);
  }
}

async function handleSubmitTask(e, assignId) {
  e.preventDefault();
  const link = document.getElementById(`link-${assignId}`).value.trim();
  const note = document.getElementById(`note-task-${assignId}`).value.trim();
  if (!link && !note) {
    showToast("Isi tautan atau catatan tugas dulu ya.", "warning");
    return;
  }

  try {
    const result = await siswaApi("submitAssignment", {
      assignmentId: Number(assignId),
      link,
      note
    });
    state.submissions[assignId] = {
      link,
      note,
      updatedAt: (result && result.updatedAt) || new Date().toISOString().slice(0, 10)
    };
    renderView();
    showToast("Tugas berhasil dikumpulkan!");
  } catch (err) {
    showToast("Gagal mengumpulkan tugas. Coba lagi.", "error");
    console.error(err);
  }
}

function renderBelajar(cls) {
  const prog = calcProgress(cls);
  const submittedCount = cls.assignments.filter((a) => !!state.submissions[a.id]).length;
  const validScores = cls.grades.map((g) => g.score).filter((s) => typeof s === "number");
  const avgScore = validScores.length
    ? (validScores.reduce((a, b) => a + b, 0) / validScores.length).toFixed(1)
    : "-";

  return `
    <div class="summary-strip">
      <div class="summary-card">
        <div class="summary-icon" style="background:var(--blue-50); color:var(--blue-600);">
          <span class="ms ms-lg ms-fill">menu_book</span>
        </div>
        <div>
          <div class="summary-num">${prog.doneM}/${prog.totalM}</div>
          <div class="summary-lbl">Materi Selesai</div>
        </div>
      </div>

      <div class="summary-card">
        <div class="summary-icon" style="background:var(--purple-50); color:var(--purple-600);">
          <span class="ms ms-lg ms-fill">upload_file</span>
        </div>
        <div>
          <div class="summary-num">${submittedCount}/${cls.assignments.length}</div>
          <div class="summary-lbl">Tugas Terkumpul</div>
        </div>
      </div>

      <div class="summary-card">
        <div class="summary-icon" style="background:var(--green-50); color:var(--green-600);">
          <span class="ms ms-lg ms-fill">trending_up</span>
        </div>
        <div>
          <div class="summary-num">${avgScore}</div>
          <div class="summary-lbl">Rata-rata Nilai</div>
        </div>
      </div>
    </div>

    <div class="card-surface">
      <div class="section-head">
        <div>
          <div class="section-title">Materi Pelajaran — ${cls.subject}</div>
          <div class="section-sub">Baca materi, tonton video, tulis catatan singkat, lalu tandai selesai</div>
        </div>
        <span class="badge b-blue"><span class="ms ms-sm">person</span><span>${cls.teacher}</span></span>
      </div>

      ${
        cls.materials.length === 0
          ? `<div class="empty-box"><span class="ms ms-lg">auto_stories</span><div>Belum ada materi di kelas ini.</div></div>`
          : `
        <div class="stream-list">
          ${cls.materials
            .map((m, i) => {
              const isDone = !!state.completedMaterials[m.id];
              const ytId = extractYT(m.youtubeUrl);
              const savedNote = state.notes[m.id] || "";
              return `
                <article class="stream-card ${isDone ? "done" : "pending-materi"}">
                  <div class="stream-top">
                    <div>
                      <span class="badge ${isDone ? "b-green" : "b-blue"}">
                        <span class="ms ms-sm">${isDone ? "check_circle" : "menu_book"}</span>
                        <span>Topik ${i + 1} • ${isDone ? "Selesai" : "Belum Selesai"}</span>
                      </span>
                      <h3 class="stream-title">${m.title}</h3>
                    </div>
                    <button class="btn btn-sm ${isDone ? "btn-soft" : "btn-success"}" onclick="toggleMaterialDone('${m.id}')">
                      <span class="ms ms-sm">${isDone ? "undo" : "check"}</span>
                      <span>${isDone ? "Batal Selesai" : "Tandai Selesai"}</span>
                    </button>
                  </div>

                  <p class="stream-desc">${m.description}</p>

                  ${
                    m.photoUrl || ytId
                      ? `
                    <div class="media-grid">
                      ${m.photoUrl ? `<div class="media-card"><img src="${m.photoUrl}" alt="${m.title}" /></div>` : ""}
                      ${
                        ytId
                          ? `<div class="media-card"><div class="yt-wrap"><iframe src="https://www.youtube.com/embed/${ytId}" title="${m.title}" allowfullscreen></iframe></div></div>`
                          : ""
                      }
                    </div>
                  `
                      : ""
                  }

                  <div class="note-box">
                    <div class="note-box-label">
                      <span class="ms ms-sm" style="color:var(--blue-600);">edit_note</span>
                      <span>Catatan Belajarku (opsional)</span>
                    </div>
                    <textarea id="note-${m.id}" placeholder="Tulis ringkasan atau hal yang ingin diingat...">${savedNote}</textarea>
                    <div style="margin-top:8px; display:flex; justify-content:flex-end;">
                      <button type="button" class="btn btn-soft btn-sm" onclick="saveNote('${m.id}')">
                        <span class="ms ms-sm">save</span>
                        <span>Simpan Catatan</span>
                      </button>
                    </div>
                  </div>
                </article>
              `;
            })
            .join("")}
        </div>
      `
      }
    </div>
  `;
}

function renderTugas(cls) {
  return `
    <div class="card-surface">
      <div class="section-head">
        <div>
          <div class="section-title">Tugas Kelas — ${cls.name}</div>
          <div class="section-sub">Cek tenggat waktu lalu kirim tautan atau catatan tugasmu</div>
        </div>
      </div>

      ${
        cls.assignments.length === 0
          ? `<div class="empty-box"><span class="ms ms-lg">assignment</span><div>Belum ada tugas untuk kelas ini.</div></div>`
          : `
        <div class="stream-list">
          ${cls.assignments
            .map((a) => {
              const sub = state.submissions[a.id];
              const isSub = !!sub;
              return `
                <article class="stream-card ${isSub ? "tugas-done" : "tugas-open"}">
                  <div class="stream-top">
                    <div>
                      <span class="badge ${isSub ? "b-green" : "b-orange"}">
                        <span class="ms ms-sm">${isSub ? "task_alt" : "schedule"}</span>
                        <span>${isSub ? "Sudah Dikumpulkan" : "Belum Dikumpulkan"}</span>
                      </span>
                      <h3 class="stream-title">${a.title}</h3>
                    </div>
                    <span class="badge b-purple"><span class="ms ms-sm">event</span><span>Tenggat: ${a.deadline}</span></span>
                  </div>

                  <p class="stream-desc">${a.instruction}</p>

                  <form class="submit-panel" onsubmit="handleSubmitTask(event, '${a.id}')">
                    <div class="submit-fields">
                      <input type="url" id="link-${a.id}" placeholder="Tempel link tugas (Drive / Docs / GitHub)" value="${sub ? sub.link : ""}" />
                      <input type="text" id="note-task-${a.id}" placeholder="Catatan singkat untuk guru" value="${sub ? sub.note : ""}" />
                    </div>
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                      <span style="font-size:12px; color:var(--text-muted);">
                        ${isSub ? `Terkirim pada ${sub.updatedAt}` : "Belum ada kiriman"}
                      </span>
                      <button type="submit" class="btn btn-sm ${isSub ? "btn-primary" : "btn-purple"}">
                        <span class="ms ms-sm">send</span>
                        <span>${isSub ? "Update Kiriman" : "Kumpulkan Tugas"}</span>
                      </button>
                    </div>
                  </form>
                </article>
              `;
            })
            .join("")}
        </div>
      `
      }
    </div>
  `;
}

function predikatOf(score) {
  if (typeof score !== "number") return { label: "-", cls: "s-none" };
  if (score >= 90) return { label: "A", cls: "pred-a" };
  if (score >= 80) return { label: "B", cls: "pred-b" };
  if (score >= 70) return { label: "C", cls: "pred-c" };
  if (score >= 60) return { label: "D", cls: "pred-d" };
  return { label: "E", cls: "pred-e" };
}

function renderNilai(cls) {
  const valid = cls.grades.map((g) => g.score).filter((s) => typeof s === "number");
  const avg = valid.length ? Math.round((valid.reduce((a, b) => a + b, 0) / valid.length) * 10) / 10 : 0;
  const pctBar = Math.min(100, Math.round(avg));
  const avgPred = predikatOf(valid.length ? avg : null);

  return `
    <div class="sheet-card">
      <div class="sheet-toolbar">
        <div class="sheet-toolbar-left">
          <span class="sheet-badge"><span class="ms ms-sm">grid_on</span> Spreadsheet Nilai</span>
          <div>
            <div class="sheet-title">Rekap Nilai — ${cls.subject}</div>
            <div class="sheet-sub">Kelas ${cls.name} • Guru: ${cls.teacher}</div>
          </div>
        </div>
        <span class="badge b-green"><span class="ms ms-sm">verified</span><span>Rata-rata: ${valid.length ? avg : "-"}</span></span>
      </div>

      <div style="padding:14px 18px; border-bottom:1px solid var(--border);">
        <div style="display:flex; justify-content:space-between; font-size:12.5px; font-weight:700; margin-bottom:4px;">
          <span>Progres Nilai Saat Ini</span>
          <span>${valid.length ? `${avg} / 100` : "Belum ada nilai"}</span>
        </div>
        <div class="progress-track light" style="margin:6px 0 0;">
          <div class="progress-fill vivid" style="width:${pctBar}%"></div>
        </div>
      </div>

      <div class="sheet-scroll">
        <table class="sheet">
          <thead>
            <tr>
              <th class="row-no">#</th>
              <th class="text-left sticky-left">Bagian Penilaian</th>
              <th>Nilai</th>
              <th>Predikat</th>
              <th>Status</th>
              <th class="text-left">Catatan Guru</th>
            </tr>
          </thead>
          <tbody>
            ${cls.grades
              .map((g, i) => {
                const hasScore = typeof g.score === "number";
                const pred = predikatOf(g.score);
                return `
                  <tr>
                    <td class="row-no">${i + 1}</td>
                    <td class="text-left sticky-left"><strong>${g.component}</strong></td>
                    <td><span class="cell-num">${hasScore ? g.score : "-"}</span></td>
                    <td class="center"><span class="predikat-pill ${pred.cls}">${pred.label}</span></td>
                    <td class="center">
                      ${
                        hasScore
                          ? `<span class="badge b-green"><span class="ms ms-sm">check_circle</span><span>Dinilai</span></span>`
                          : `<span class="badge b-orange"><span class="ms ms-sm">hourglass</span><span>Menunggu</span></span>`
                      }
                    </td>
                    <td class="text-left" style="color:var(--text-muted);">${g.note || "-"}</td>
                  </tr>
                `;
              })
              .join("")}
          </tbody>
          <tfoot>
            <tr>
              <td class="row-no" style="background:#f1f6fc;">Σ</td>
              <td class="text-left sticky-left sheet-label" style="background:#f1f6fc;">Rata-rata Keseluruhan</td>
              <td class="center" style="font-size:15px;">${valid.length ? avg : "-"}</td>
              <td class="center"><span class="predikat-pill ${avgPred.cls}">${avgPred.label}</span></td>
              <td class="center" style="font-size:12px;">${valid.length}/${cls.grades.length} komponen</td>
              <td class="text-left" style="color:var(--text-muted); font-weight:600;">Dihitung otomatis dari nilai yang sudah masuk</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  `;
}

function renderView() {
  const cls = getClass();
  const target = document.getElementById("studentView");
  if (!target) return;

  if (!state.ready) {
    target.innerHTML = `<div class="card-surface"><div class="empty-box"><span class="ms ms-lg">hourglass_top</span><div>Memuat data dari database...</div></div></div>`;
    return;
  }

  if (!cls) {
    target.innerHTML = `<div class="card-surface"><div class="empty-box"><span class="ms ms-lg">school</span><div>Kamu belum terdaftar di kelas mana pun. Hubungi guru untuk didaftarkan.</div></div></div>`;
    return;
  }

  let html = "";
  if (state.activeTab === "belajar") html = renderBelajar(cls);
  else if (state.activeTab === "tugas") html = renderTugas(cls);
  else if (state.activeTab === "nilai") html = renderNilai(cls);
  target.innerHTML = `<div class="tab-enter">${html}</div>`;
}

// Halaman /grades atau URL ?tab=nilai langsung membuka tab Nilai.
var initialTab = "belajar";
try {
  var params = new URLSearchParams(window.location.search);
  var wanted = params.get("tab");
  if (wanted === "belajar" || wanted === "tugas" || wanted === "nilai") {
    initialTab = wanted;
  } else if (window.location.pathname.indexOf("/grades") === 0) {
    initialTab = "nilai";
  }
} catch (e) {
  initialTab = "belajar";
}
if (initialTab !== "belajar") {
  state.activeTab = initialTab;
  document.querySelectorAll(".desk-tab, .bottom-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === initialTab);
  });
}

// Muat data awal dari database.
loadSiswaData().catch(function (err) {
  console.error(err);
  const target = document.getElementById("studentView");
  if (target) {
    target.innerHTML = `<div class="card-surface"><div class="empty-box"><span class="ms ms-lg">cloud_off</span><div>Gagal memuat data. Pastikan database Docker berjalan.</div></div></div>`;
  }
});
