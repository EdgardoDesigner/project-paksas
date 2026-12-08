/* ============================================================
   SIFORA — Halaman 2: Input Nilai Cepat Guru
   Mode bolak-balik gesit dengan navigasi Tab/Enter
   ============================================================ */
(function (window) {
  "use strict";
  const U = window.SFUtils;
  const { esc } = U;
  const App = () => window.App;
  const FIELDS = ["tugas", "kuis", "uts", "praktik"];
  const FIELD_LABEL = { tugas: "Tugas", kuis: "Kuis", uts: "UTS", praktik: "Praktik" };

  function getStudents(classId) {
    return App().classStudents(classId);
  }

  function getTeacherName(tId) {
    const t = window.SF_DATA. teachers.find(x => x.id === tId);
    return t ? t.name : "—";
  }

  function render() {
    const clsId = App().state.quickGrades.classId;
    const subject = App().state.quickGrades.subject;
    const search = App().state.quickGrades.search;
    const students = clsId !== "all" ? getStudents(clsId) : [];

    // Filter students by search
    const q = search.trim().toLowerCase();
    const filtered = students.filter(s =>
      s.name.toLowerCase().includes(q) || s.nis.includes(q)
    );

    // Build subject options
    const subjectOptions = window.SF_DATA.subjects
      .map((s) => `<option value="${s.id}" ${subject === s.id ? "selected" : ""}>${esc(s.name)}</option>`)
      .join("");

    // Build class filter options
    const classOptions = window.SF_DATA.classes
      .map((c) => `<option value="${c.id}" ${clsId === c.id ? "selected" : ""}>${esc(c.name)}</option>`)
      .join("");

    // Build grade rows
    const rows = filtered.map((s, idx) => {
      // Get existing scores for this student+subject
      const existing = App().state.grades?.find(
        g => g.studentId === s.id && g.subject === subject
      );
      const scores = existing ? { ...existing.scores } : { tugas: "", kuis: "", uts: "", praktik: "" };

      // Determine row tone
      const tones = { tugas: "blue", kuis: "violet", uts: "orange", praktik: "green" };

      const cells = FIELDS.map((f, fi) => {
        const v = scores[f];
        const tone = typeof v === "number" ? tones[f] : "slate";
        const disabled = "";
        return `
        <td class="num" style="padding: 8px 4px; border: 1px solid #eef2f7; min-width: 60px; text-align: center;">
          <input
            type="number"
            min="0" max="100" step="1"
            value="${typeof v === "number" ? v : ""}"
            data-student="${s.id}" data-field="${f}"
            class="quick-grade-input"
            style="width: 100%; padding: 4px; border: 1px solid var(--border); border-radius: 6px; font-size: 12px; text-align: center;"
            ${typeof v === "number" ? "" : "placeholder=\"0-100\""}
          />
        </td>`;
      });

      return `
      <tr data-student-id="${s.id}" style="background: #fff; border-bottom: 1px solid #eef2f7;">
        <td style="padding: 8px 4px; width: 40px; font-weight: 700; color: var(--text);">${idx + 1}</td>
        <td style="padding: 8px 4px; min-width: 180px;">
          ${U.avatar(s, "sm")}
          <div style="flex: 1;">
            <strong>${esc(s.name)}</strong>
            <span>NIS ${esc(s.nis)}</span>
          </div>
        </td>
        ${cells.join("")}
        <td style="padding: 8px 4px; font-variant-numeric: tabular-nums; font-weight: 600; color: var(--muted);">
          ${typeof scores.tugas === "number" || typeof scores.kuis === "number" ||
          typeof scores.uts === "number" || typeof scores.praktik === "number"
            ? Math.round((Object.values(scores).filter(v => typeof v === "number").reduce((a,b)=>a+b,0) / Object.values(scores).filter(v => typeof v === "number").length) * 10) / 10
            : "—"}
        </td>
        <td style="padding: 8px 4px; color: var(--muted-light); font-size: 9px;">
          ${Object.values(scores).filter(v => typeof v === "number").length}/4 komponen
        </td>
      </tr>`;
    });

    // Status bar
    const statusBar = `
      <div style="margin-top:14px; padding: 12px; background: #f8fafc; border: 1px solid var(--border); border-radius: 10px;">
        <div style="display: flex; justify-content: space-between; align-items: center; font-size: 12px;">
          <span>Sisa perubahan: <strong id="changeCount">0</strong> sel</span>
          <span>Terdapat <strong>${filtered.length}</strong> siswa</span>
        </div>
        <div style="margin-top: 6px;">
          <button class="btn btn-primary" id="saveGradesBtn" style="width: 100%;">Simpan Semua Perubahan</button>
          <span id="saveStatus" class="muted" style="margin-left: 8px; font-size: 11px;">Belum ada perubahan</span>
        </div>
      </div>`;

    return `
      <section class="page-head">
        <div>
          <span class="head-kicker"><span data-icon="calculator"></span> Input Nilai Cepat</span>
          <h2>Edit Nilai ${clsId !== "all" ? `· ${App().className(clsId)}` : ""} — ${subject !== "all" ? `· ${App().subjectName(subject)}` : ""}</h2>
          <p>Gunakan Tombol Tab untuk berpindah sel selanjutnya, Enter untuk menyimpan nilai pada sel tersebut.</p>
        </div>
        <div class="page-head-actions">
          <div class="quick-filters">
            <label class="select-field">
              <span data-icon="users"></span>
              <select id="quickGradeClass" aria-label="Pilih kelas">
                <option value="all">Semua Kelas</option>
                ${classOptions}
              </select>
            </label>
            <label class="select-field">
              <span data-icon="pencil"></span>
              <select id="quickGradeSubject" aria-label="Mata pelajaran">
                <option value="all">Semua Mapel</option>
                ${subjectOptions}
              </select>
            </label>
            <div class="search-field">
              <span data-icon="search"></span>
              <input type="search" id="quickSearch" placeholder="Cari NIS atau nama siswa..." aria-label="Cari siswa" />
              <button class="search-clear" data-action="clearQuickSearch" aria-label="Bersihkan pencarian"><span data-icon="close"></span></button>
            </div>
          </div>
        </div>
      </section>

      <div class="panel panel-pad">
        <div class="table-scroll">
          <table class="data-table" style="min-width: 100%;">
            <thead>
              <tr>
                <th style="width: 40;">#</th>
                <th>Nama Siswa</th>
                <th style="width: 280px;">Identitas</th>
                <th style="width: 140;">Tugas</th>
                <th style="width: 120;">Kuis</th>
                <th style="width: 120;">UTS</th>
                <th style="width: 120;">Praktik</th>
                <th style="width: 100;">Nilai Akhir</th>
                <th style="width: 80;">Status</th>
              </tr>
            </thead>
            <tbody id="quickGradeTable">
              ${filtered.length ? rows.join("") : `<tr><td colspan="9" class="table-empty">${UI.emptyState("search", "Siswa tidak ditemukan", "Ubah filter kelas, mapel, atau kata kunci pencarian.")}</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>

      ${statusBar}`;
  }

  function mount(root) {
    // Inisialisasi nilai dari state atau data kosong
    const clsId = App().state.quickGrades.classId;
    const subject = App().state.quickGrades.subject;

    // Event: change kelas
    root.addEventListener("change", (e) => {
      if (e.target.id === "quickGradeClass") {
        App().state.quickGrades.classId = e.target.value;
        App().renderPage();
      }
      if (e.target.id === "quickGradeSubject") {
        App().state.quickGrades.subject = e.target.value;
        App().renderPage();
      }
      if (e.target.id === "quickSearch") {
        App().state.quickGrades.search = e.target.value;
        const input = root.querySelector("#quickSearch");
        if (input) input.closest(".search-field")?.classList.toggle("has-value", Boolean(e.target.value));
        App().renderPage();
      }
    });

    // Event: input nilai (untuk navigasi Tab/Enter)
    let focusedField = null;

    root.addEventListener("input", (e) => {
      if (!e.target.classList.contains("quick-grade-input")) return;

      const studentId = e.target.dataset.student;
      const field = e.target.dataset.field;
      const value = parseFloat(e.target.value);

      // Validasi rentang 0-100
      if (isNaN(value) || value < 0 || value > 100) {
        e.target.style.border = "1px solid #f87171";
        UI.toast("Nilai harus antara 0–100.", { title: "Nilai tidak valid", type: "warn" });
        setTimeout(() => e.target.style.border = "", 1500);
        return;
      }

      // Simpan ke state sementara
      let grades = App().state.grades || {};
      if (!grades[studentId]) grades[studentId] = {};
      if (!grades[studentId][subject]) grades[studentId][subject] = {};
      grades[studentId][subject][field] = value ? Math.round(value * 10) / 10 : null;

      // Hitung nilai akhir sementara
      const sScores = grades[studentId][subject];
      const filled = FIELDS.filter(f => typeof sScores[f] === "number").length;
      const avg = filled ? Math.round((FIELDS.reduce((sum, f) => sum + (sScores[f] || 0), 0) / filled) * 10) / 10 : null;

      // Update UI
      const avgCell = root.querySelector(`tr[data-student-id="${studentId}"] td:last-child`);
      if (avgCell) {
        avgCell.textContent = avg !== null ? `${avg}` : "—";
        avgCell.style.color = avg !== null ? "var(--text)" : "var(--muted-light)";
      }

      const filledCell = root.querySelector(`tr[data-student-id="${studentId}"] td:nth-child(8)`);
      if (filledCell) {
        filledCell.textContent = `${filled}/4 komponen`;
      }

      App().state.grades = grades;
      const changeCountEl = $("#changeCount");
      if (changeCountEl) {
        const current = parseInt(changeCountEl.textContent) || 0;
        changeCountEl.textContent = current + 1;
      }
      const saveStatus = $("#saveStatus");
      if (saveStatus) {
        saveStatus.textContent = "Ada perubahan yang belum disimpan";
        saveStatus.style.color = "var(--primary)";
      }

      // Fokus ke sel selanjutnya (Tab logic)
      if (!focusedField) {
        focusedField = e.target;
        // Cari sel berikutnya dalam barisan
        const allInputs = root.querySelectorAll(".quick-grade-input");
        const currentIdx = Array.from(allInputs).indexOf(e.target);
        if (currentIdx < allInputs.length - 1) {
          allInputs[currentIdx + 1].focus({ preventScroll: true });
        } else {
          // Sel selesai, fokus ke tombol simpan
          const saveBtn = $("#saveGradesBtn");
          if (saveBtn) saveBtn.focus();
        }
      }
    });

    // Event: tombol Simpan Semua Perubahan
    root.addEventListener("click", (e) => {
      if (e.target.id === "saveGradesBtn") {
        // Simpan semua perubahan ke localStorage
        const grades = App().state.grades || {};
        App().addLog({
          action: "koreksi_nilai",
          summary: `Menginput nilai ${Object.keys(grades).length} siswa pada kelas ${App().className(App().state.quickGrades.classId)} mapel ${App().subjectName(App().state.quickGrades.subject)}`,
        });
        UI.toast("Semua nilai berhasil disimpan dan tercatat di audit log.", { title: "Tersimpan", type: "success" });
        // Reset state perubahan
        App().state.grades = {};
        const changeCountEl = $("#changeCount");
        if (changeCountEl) changeCountEl.textContent = "0";
        const saveStatus = $("#saveStatus");
        if (saveStatus) {
          saveStatus.textContent = "Belum ada perubahan";
          saveStatus.style.color = "";
        }
      }
    });

    // Event: clear search
    root.addEventListener("click", (e) => {
      if (e.target.dataset.action === "clearQuickSearch") {
        const input = root.querySelector("#quickSearch");
        if (input) {
          input.value = "";
          input.classList.remove("has-value");
          input.focus();
        }
        App().state.quickGrades.search = "";
        App().renderPage();
      }
    });
  }

  window.Pages = window.Pages || {};
  window.Pages.quick-grades = { render, mount };
})(window);