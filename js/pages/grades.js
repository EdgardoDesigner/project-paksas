/* ============================================================
   SIFORA — Halaman 3: Data Siswa & Nilai
   ============================================================ */
(function (window) {
  "use strict";
  const U = window.SFUtils;
  const { esc } = U;
  const App = () => window.App;
  const FIELDS = ["tugas", "kuis", "uts", "praktik"];
  const FIELD_LABEL = { tugas: "Tugas", kuis: "Kuis", uts: "UTS", praktik: "Praktik" };

  function filteredRecords() {
    const f = App().state.ui.grades;
    const q = f.search.trim().toLowerCase();
    return App()
      .state.grades.map((g) => {
        const student = App().getUser(g.studentId);
        return { ...g, student };
      })
      .filter((g) => {
        if (!g.student) return false;
        if (f.classId !== "all" && g.classId !== f.classId) return false;
        if (f.subject !== "all" && g.subject !== f.subject) return false;
        if (f.teacherId !== "all" && g.teacherId !== f.teacherId) return false;
        if (q) {
          const hay = [g.student.name, g.student.nis, App().className(g.classId), App().subjectName(g.subject)]
            .join(" ")
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.classId !== b.classId) return App().className(a.classId).localeCompare(App().className(b.classId));
        return a.student.name.localeCompare(b.student.name, "id");
      });
  }

  function studentAggregates(records) {
    const map = new Map();
    records.forEach((r) => {
      const final = App().gradeFinal(r);
      if (final == null) return;
      if (!map.has(r.studentId)) {
        map.set(r.studentId, { studentId: r.studentId, name: r.student?.name || "—", classId: r.classId, finals: [] });
      }
      map.get(r.studentId).finals.push(final);
    });
    return Array.from(map.values()).map((s) => ({ ...s, avg: U.avg(s.finals) }));
  }

  function stats(records) {
    const aggs = studentAggregates(records);
    const tuntas = aggs.filter((a) => a.avg >= 75).length;
    const avgScore = aggs.length ? U.avg(aggs.map((a) => a.avg)) : 0;
    const top = aggs.slice().sort((a, b) => b.avg - a.avg)[0];
    const filled = records.reduce(
      (acc, r) => acc + FIELDS.filter((f) => typeof r.scores?.[f] === "number").length,
      0
    );
    const totalFields = records.length * 4;
    return {
      aggs, tuntas, belum: aggs.length - tuntas, avgScore,
      top, filled, totalFields,
      completeness: U.pct(filled, totalFields),
    };
  }

  function statsHTML(records) {
    const s = stats(records);
    return `
      <div class="stat-card s-blue">
        <div class="sc-label">${UI.icon("chart", 13)} Rata-rata Kelas</div>
        <div class="sc-value tnum">${s.aggs.length ? s.avgScore.toFixed(1).replace(".", ",") : "—"}<small>/100</small></div>
        <div class="sc-sub">${s.aggs.length} siswa · ${records.length} penilaian</div>
      </div>
      <div class="stat-card s-violet">
        <div class="sc-label">${UI.icon("trendUp", 13)} Nilai Tertinggi</div>
        <div class="sc-value tnum">${s.top ? s.top.avg.toFixed(1).replace(".", ",") : "—"}<small>/100</small></div>
        <div class="sc-sub">${s.top ? esc(s.top.name) : "Belum ada nilai"}</div>
      </div>
      <div class="stat-card s-green">
        <div class="sc-label">${UI.icon("checkCircle", 13)} Siswa Tuntas</div>
        <div class="sc-value tnum">${s.tuntas}<small> siswa</small></div>
        <div class="sc-sub">${s.aggs.length ? U.pct(s.tuntas, s.aggs.length) : 0}% mencapai KKM 75</div>
      </div>
      <div class="stat-card s-orange">
        <div class="sc-label">${UI.icon("alert", 13)} Belum Tuntas / Lengkap</div>
        <div class="sc-value tnum">${s.belum}<small> siswa</small></div>
        <div class="sc-sub">${s.completeness}% komponen nilai terisi</div>
      </div>`;
  }

  function componentCell(value) {
    if (typeof value !== "number") return `<td class="score-cell empty">–</td>`;
    return `<td class="score-cell">${value}</td>`;
  }

  function rowsHTML(records) {
    if (!records.length) {
      return `<tr><td colspan="9" class="table-empty">${UI.emptyState("search", "Data nilai tidak ditemukan", "Ubah kombinasi filter kelas, mata pelajaran, guru, atau kata kunci pencarian.")}</td></tr>`;
    }
    return records
      .map((r) => {
        const final = App().gradeFinal(r);
        const complete = FIELDS.filter((f) => typeof r.scores?.[f] === "number").length;
        const tone = final == null ? "" : final >= 75 ? "green" : final >= 65 ? "orange" : "pink";
        return `
        <tr data-grade-id="${r.id}">
          <td>
            <div class="cell-user">
              ${UI.avatar(r.student, "sm")}
              <div class="cell-copy">
                <strong>${esc(r.student.name)}</strong>
                <span>NIS ${esc(r.student.nis || "—")}</span>
              </div>
            </div>
          </td>
          <td>
            <div class="cell-sub">
              <strong>${esc(App().subjectName(r.subject))}</strong>
              <span>${esc(App().className(r.classId))} · ${esc(App().getUser(r.teacherId)?.name || "—")}</span>
            </div>
          </td>
          ${componentCell(r.scores.tugas)}
          ${componentCell(r.scores.kuis)}
          ${componentCell(r.scores.uts)}
          ${componentCell(r.scores.praktik)}
          <td class="num"><span class="score-final ${final == null ? "" : final >= 75 ? "good" : final >= 65 ? "mid" : "low"}">${final == null ? "—" : final.toFixed(1).replace(".", ",")}</span></td>
          <td>
            <span class="badge badge-${tone || "slate"} soft">${final == null ? "Belum dinilai" : final >= 75 ? "Tuntas" : "Belum Tuntas"}</span>
            <div class="field-help" style="margin-top:3px;">${complete}/4 komponen</div>
          </td>
          <td class="actions-col">
            <div class="row-actions">
              <button class="btn btn-ghost btn-sm" data-grade-action="detail">${UI.icon("eye", 14)} Detail</button>
              <button class="btn btn-ghost btn-sm" data-grade-action="correct">${UI.icon("edit", 14)} Koreksi</button>
            </div>
          </td>
        </tr>`;
      })
      .join("");
  }

  function footHTML(records) {
    const f = App().state.ui.grades;
    const bits = [];
    if (f.classId !== "all") bits.push(App().className(f.classId));
    if (f.subject !== "all") bits.push(App().subjectName(f.subject));
    if (bits.length) bits.unshift("Filter aktif:");
    return `<span>Menampilkan <strong>${records.length}</strong> baris nilai ${bits.length ? "· " + esc(bits.join(" ")) : "dari seluruh kelas"}</span>
      <span class="page-size">${UI.icon("lock", 12)} Koreksi nilai memerlukan alasan</span>`;
  }

  function render() {
    const f = App().state.ui.grades;
    const records = filteredRecords();
    const subjectOptions = window.SF_DATA.subjects
      .map((s) => `<option value="${s.id}" ${f.subject === s.id ? "selected" : ""}>${esc(s.name)}</option>`)
      .join("");
    const classOptions = window.SF_DATA.classes
      .map((c) => `<option value="${c.id}" ${f.classId === c.id ? "selected" : ""}>${esc(c.name)}</option>`)
      .join("");
    const teacherOptions = App()
      .state.users.filter((u) => u.role === "guru")
      .map((u) => `<option value="${u.id}" ${f.teacherId === u.id ? "selected" : ""}>${esc(u.name)}</option>`)
      .join("");

    return `
      <section class="page-head">
        <div>
          <span class="head-kicker">${UI.icon("chart", 13)} Rekap akademik · Semester Ganjil</span>
          <h2>Data Siswa &amp; Nilai</h2>
          <p>Pantau nilai lintas kelas dan mata pelajaran. Koreksi hanya dapat dilakukan dengan alasan yang tercatat pada audit log.</p>
        </div>
        <div class="page-head-actions">
          <button class="btn btn-ghost" data-grade-action="reset-filter">${UI.icon("refresh", 16)} Reset filter</button>
          <button class="btn btn-primary" data-grade-action="export">${UI.icon("download", 16)} Ekspor rekap</button>
        </div>
      </section>

      <div class="panel" style="margin-bottom:14px;">
        <div class="filter-grid" style="border-bottom:none; border-radius:18px;">
          <div class="filter-field">
            <label for="gradeClass">Kelas</label>
            <select class="select" id="gradeClass">
              <option value="all">Semua kelas</option>
              ${classOptions}
            </select>
          </div>
          <div class="filter-field">
            <label for="gradeSubject">Mata pelajaran</label>
            <select class="select" id="gradeSubject">
              <option value="all">Semua mapel</option>
              ${subjectOptions}
            </select>
          </div>
          <div class="filter-field">
            <label for="gradeTeacher">Guru pengampu</label>
            <select class="select" id="gradeTeacher">
              <option value="all">Semua guru</option>
              ${teacherOptions}
            </select>
          </div>
          <div class="filter-field search-field">
            <label for="gradeSearch">Cari siswa</label>
            <input type="search" id="gradeSearch" placeholder="Nama atau NIS…" value="${esc(f.search)}" />
          </div>
        </div>
      </div>

      <div class="grade-stats" id="gradeStats">${statsHTML(records)}</div>

      <div class="panel table-panel">
        <div class="panel-head" style="padding:15px 16px 4px;">
          <div>
            <h3>Rekap Nilai Siswa</h3>
            <p>Nilai akhir dihitung berbobot: Tugas 30% · Kuis 20% · UTS 25% · Praktik 25%.</p>
          </div>
          <div class="help-banner" style="margin-left:auto; padding:7px 10px;">${UI.icon("shield", 15)}<span>Mode baca aman aktif</span></div>
        </div>
        <div class="table-scroll">
          <table class="data-table" style="min-width:1000px;">
            <thead>
              <tr>
                <th>Nama Siswa</th>
                <th>Kelas &amp; Mapel</th>
                <th class="num">Tugas</th>
                <th class="num">Kuis</th>
                <th class="num">UTS</th>
                <th class="num">Praktik</th>
                <th class="num">Nilai Akhir</th>
                <th>Status</th>
                <th class="actions-col">Aksi</th>
              </tr>
            </thead>
            <tbody id="gradeTableBody">${rowsHTML(records)}</tbody>
          </table>
        </div>
        <div class="table-foot" id="gradeTableFoot">${footHTML(records)}</div>
      </div>`;
  }

  function refresh(root) {
    const records = filteredRecords();
    const statsEl = root.querySelector("#gradeStats");
    const tbody = root.querySelector("#gradeTableBody");
    const foot = root.querySelector("#gradeTableFoot");
    if (statsEl) statsEl.innerHTML = statsHTML(records);
    if (tbody) tbody.innerHTML = rowsHTML(records);
    if (foot) foot.innerHTML = footHTML(records);
    Icons.hydrate(tbody);
  }

  function getRecord(recordId) {
    return App().state.grades.find((g) => g.id === recordId);
  }

  function openDetail(recordId) {
    const r = getRecord(recordId);
    if (!r) return;
    const student = App().getUser(r.studentId);
    const final = App().gradeFinal(r);
    const teacher = App().getUser(r.teacherId);

    const scores = FIELDS.map((f) => {
      const v = r.scores?.[f];
      return `<div class="score-row">
        <span>${FIELD_LABEL[f]} <small style="color:#94a3b8;">(${f === "tugas" ? "30" : f === "kuis" ? "20" : "25"}%)</small></span>
        ${UI.progress(typeof v === "number" ? v : 0, v == null ? "slate" : v >= 80 ? "green" : v >= 70 ? "blue" : "orange", { thin: true })}
        <b>${typeof v === "number" ? v : "–"}</b>
      </div>`;
    }).join("");

    UI.modal.open({
      title: "Detail Nilai Siswa",
      subtitle: "Rincian komponen penilaian dan capaian akhir.",
      eyebrow: "Rekap nilai",
      icon: "eye",
      tone: "blue",
      size: "md",
      body: `
        <div class="detail-spotlight">
          ${UI.avatar(student, "lg")}
          <div class="spot-copy">
            <strong>${esc(student?.name || "—")}</strong>
            <span>NIS ${esc(student?.nis || "—")} · ${esc(App().className(r.classId))}</span>
            <div class="detail-chips">
              <span class="chip">${UI.icon("book", 12)}${esc(App().subjectName(r.subject))}</span>
              <span class="chip">${esc(teacher?.name || "—")}</span>
            </div>
          </div>
          ${UI.scoreBadge(final)}
        </div>
        <div class="score-breakdown">${scores}</div>
        <div class="final-band">
          <div>
            <span class="fb-label">NILAI AKHIR</span>
            <div class="fb-value tnum">${final == null ? "—" : final.toFixed(1).replace(".", ",")}<small>/100</small></div>
          </div>
          <div style="text-align:right;">
            <span class="fb-label">KKM</span>
            <div style="font-size:13px;font-weight:800;color:${final >= 75 ? "#15803d" : "#be185d"};">${final == null ? "Belum dinilai" : final >= 75 ? "Tuntas" : "Belum Tuntas"}</div>
          </div>
        </div>
        <div class="note-box"><strong>Catatan guru</strong>${esc(r.note || "Tidak ada catatan tambahan untuk siswa ini.")}</div>
        <div class="note-box"><strong>Terakhir diperbarui</strong>${U.fmtDateTime(r.updatedAt)} · oleh ${esc(teacher?.name || "Guru pengampu")}</div>`,
      footer: `
        <button class="btn btn-ghost" data-close>Tutup</button>
        <button class="btn btn-primary" id="detailCorrect">${UI.icon("edit", 16)} Koreksi Nilai</button>`,
      onMount: (h) => {
        h.root.querySelector("#detailCorrect").addEventListener("click", () => {
          h.close();
          setTimeout(() => openCorrection(recordId), 120);
        });
      },
    });
  }

  function openCorrection(recordId) {
    const r = getRecord(recordId);
    if (!r) return;
    const student = App().getUser(r.studentId);
    const teacher = App().getUser(r.teacherId);
    const before = { ...r.scores };

    const inputs = FIELDS.map(
      (f) => `
      <div class="form-field">
        <label for="corr_${f}">${FIELD_LABEL[f]} <span style="color:#94a3b8;font-weight:500;">(0–100)</span></label>
        <input class="input" type="number" id="corr_${f}" min="0" max="100" step="0.1" value="${typeof r.scores?.[f] === "number" ? r.scores[f] : ""}" placeholder="Belum diisi" />
      </div>`
    ).join("");

    const body = `
      <div class="detail-spotlight">
        ${UI.avatar(student, "lg")}
        <div class="spot-copy">
          <strong>${esc(student?.name || "—")}</strong>
          <span>${esc(App().className(r.classId))} · ${esc(App().subjectName(r.subject))}</span>
          <div class="detail-chips"><span class="chip">${esc(teacher?.name || "—")}</span><span class="chip">Nilai akhir saat ini: <strong>${(App().gradeFinal(r) ?? 0).toFixed(1).replace(".", ",")}</strong></span></div>
        </div>
      </div>
      <div class="form-note">${UI.icon("shield", 16)}<span>Koreksi nilai Super Admin akan tercatat pada audit log, termasuk nilai sebelum &amp; sesudah perubahan. Guru pengampu tetap dapat melihat nilai terbaru.</span></div>
      <form id="correctionForm" novalidate>
        <div class="form-grid" style="margin-top:14px;">${inputs}</div>
        <div class="form-field" style="margin-top:14px;">
          <label for="corrReason">Alasan perubahan <span class="req">*</span></label>
          <textarea class="textarea" id="corrReason" placeholder="Contoh: Koreksi kesalahan input nilai Praktik setelah verifikasi lembar jawaban fisik." required minlength="10"></textarea>
          <span class="field-help">Wajib diisi minimal 10 karakter. Alasan akan dicantumkan pada audit log.</span>
        </div>
        <label class="check-line" style="margin-top:12px;">
          <input type="checkbox" id="corrConfirm" />
          <span>Saya memastikan perubahan nilai sudah sesuai dengan bukti penilaian dan kebijakan sekolah.</span>
        </label>
      </form>`;

    UI.modal.open({
      title: "Koreksi Nilai (Audit)",
      subtitle: "Perubahan nilai harus disertai alasan yang dapat dipertanggungjawabkan.",
      eyebrow: "Mode aman",
      icon: "edit",
      tone: "orange",
      size: "md",
      body,
      footer: `
        <button class="btn btn-ghost" data-close>Batal</button>
        <button class="btn btn-primary" type="submit" form="correctionForm">${UI.icon("check", 16)} Simpan Koreksi</button>`,
      onMount: (h) => {
        const form = h.root.querySelector("#correctionForm");
        form.addEventListener("submit", (e) => {
          e.preventDefault();
          const reason = h.root.querySelector("#corrReason").value.trim();
          const confirmed = h.root.querySelector("#corrConfirm").checked;
          if (reason.length < 10) {
            UI.toast("Alasan perubahan minimal 10 karakter.", { title: "Alasan belum lengkap", type: "warn" });
            h.root.querySelector("#corrReason").focus();
            return;
          }
          if (!confirmed) {
            UI.toast("Centang pernyataan konfirmasi sebelum menyimpan.", { title: "Konfirmasi diperlukan", type: "warn" });
            return;
          }
          const next = {};
          let hasValue = false;
          for (const f of FIELDS) {
            const raw = h.root.querySelector(`#corr_${f}`).value;
            if (raw === "") {
              next[f] = null;
            } else {
              const n = Number(raw);
              if (Number.isNaN(n) || n < 0 || n > 100) {
                UI.toast(`Nilai ${FIELD_LABEL[f]} harus berada pada rentang 0–100.`, { title: "Nilai tidak valid", type: "error" });
                return;
              }
              next[f] = Math.round(n * 10) / 10;
              hasValue = true;
            }
          }
          if (!hasValue) {
            UI.toast("Minimal satu komponen nilai harus diisi.", { title: "Nilai kosong", type: "warn" });
            return;
          }
          const changes = FIELDS.filter((f) => before[f] !== next[f])
            .map((f) => `${FIELD_LABEL[f]} ${before[f] ?? "–"} → ${next[f] ?? "–"}`)
            .join(", ");
          if (!changes) {
            UI.toast("Tidak ada nilai yang berubah.", { title: "Tidak ada perubahan", type: "info" });
            return;
          }
          r.scores = next;
          r.updatedAt = new Date().toISOString();
          App().addLog({
            action: "koreksi_nilai",
            summary: `Mengoreksi nilai ${student?.name} (${App().className(r.classId)} · ${App().subjectName(r.subject)}): ${changes}. Alasan: ${reason}`,
            target: "Nilai · " + App().subjectName(r.subject),
          });
          App().save();
          h.close();
          App().renderPage();
          UI.toast(`Nilai ${student?.name} diperbarui dan tercatat di audit log.`, { title: "Koreksi tersimpan" });
        });
      },
    });
  }

  function exportGrades() {
    const records = filteredRecords();
    if (!records.length) {
      UI.toast("Tidak ada data untuk diekspor pada filter saat ini.", { title: "Data kosong", type: "warn" });
      return;
    }
    const rows = [
      ["Nama Siswa", "NIS", "Kelas", "Mata Pelajaran", "Guru Pengampu", "Tugas", "Kuis", "UTS", "Praktik", "Nilai Akhir", "Status"],
      ...records.map((r) => {
        const final = App().gradeFinal(r);
        return [
          r.student.name, r.student.nis, App().className(r.classId), App().subjectName(r.subject),
          App().getUser(r.teacherId)?.name || "", r.scores.tugas ?? "", r.scores.kuis ?? "", r.scores.uts ?? "", r.scores.praktik ?? "",
          final == null ? "" : final.toFixed(1).replace(".", ","), final == null ? "Belum dinilai" : final >= 75 ? "Tuntas" : "Belum Tuntas",
        ];
      }),
    ];
    U.downloadCsv(`rekap-nilai-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    App().addLog({
      action: "ekspor_data",
      summary: `Mengekspor rekap nilai ${records.length} baris ke CSV.`,
      target: "Laporan · Nilai",
    });
    UI.toast(`${records.length} baris rekap nilai diekspor.`, { title: "Ekspor selesai" });
  }

  function mount(root) {
    const sync = (key, value) => {
      App().state.ui.grades[key] = value;
      refresh(root);
    };

    root.addEventListener("change", (e) => {
      if (e.target.id === "gradeClass") sync("classId", e.target.value);
      if (e.target.id === "gradeSubject") sync("subject", e.target.value);
      if (e.target.id === "gradeTeacher") sync("teacherId", e.target.value);
    });

    root.addEventListener("input", (e) => {
      if (e.target.id === "gradeSearch") sync("search", e.target.value);
    });

    root.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-grade-action]");
      if (btn) {
        const action = btn.dataset.gradeAction;
        if (action === "export") return exportGrades();
        if (action === "reset-filter") {
          App().state.ui.grades = { classId: "all", subject: "all", teacherId: "all", search: "" };
          App().renderPage();
          UI.toast("Filter nilai dikembalikan ke semua data.", { title: "Filter direset", type: "info" });
          return;
        }
      }
      const row = e.target.closest("[data-grade-id]");
      const action = e.target.closest("[data-grade-action]")?.dataset.gradeAction;
      if (!row || !action) return;
      if (action === "detail") openDetail(row.dataset.gradeId);
      if (action === "correct") openCorrection(row.dataset.gradeId);
    });
  }

  window.Pages = window.Pages || {};
  window.Pages.grades = { render, mount };
})(window);
