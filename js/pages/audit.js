/* ============================================================
   SIFORA — Halaman 5: Log Aktivitas / Audit
   ============================================================ */
(function (window) {
  "use strict";
  const U = window.SFUtils;
  const { esc } = U;
  const App = () => window.App;

  const ACTION_META = {
    edit_tugas: { label: "Edit Tugas", tone: "orange", icon: "edit" },
    koreksi_nilai: { label: "Koreksi Nilai", tone: "violet", icon: "chart" },
    ubah_user: { label: "Ubah Pengguna", tone: "blue", icon: "users" },
    tambah_user: { label: "Tambah Pengguna", tone: "green", icon: "userPlus" },
    impor_user: { label: "Impor Massal", tone: "navy", icon: "upload" },
    reset_akses: { label: "Reset Akses", tone: "pink", icon: "key" },
    login: { label: "Login", tone: "slate", icon: "lock" },
    ekspor_data: { label: "Ekspor Data", tone: "slate", icon: "download" },
  };

  function actionMeta(action) {
    return ACTION_META[action] || { label: action, tone: "slate", icon: "activity" };
  }

  function actionBadge(action) {
    const m = actionMeta(action);
    return `<span class="badge badge-${m.tone} soft audit-type">${UI.icon(m.icon, 11)}${esc(m.label)}</span>`;
  }

  function roleChip(role) {
    if (role === "Super Admin") return `<span class="badge badge-navy soft" style="font-size:9px;">${esc(role)}</span>`;
    if (role === "Guru") return `<span class="badge badge-violet soft" style="font-size:9px;">${esc(role)}</span>`;
    return `<span class="badge badge-slate soft" style="font-size:9px;">${esc(role)}</span>`;
  }

  function rangeStart(range) {
    const now = new Date();
    if (range === "today") {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      return d.getTime();
    }
    if (range === "7d") return now.getTime() - 7 * 86400000;
    if (range === "30d") return now.getTime() - 30 * 86400000;
    return 0;
  }

  function filteredLogs() {
    const ui = App().state.ui.audit;
    const q = ui.search.trim().toLowerCase();
    const start = rangeStart(ui.range || "all");
    return App()
      .state.logs.filter((l) => {
        if (ui.action !== "all" && l.action !== ui.action) return false;
        if (start && new Date(l.at).getTime() < start) return false;
        if (q) {
          const hay = [l.actor, l.summary, l.target, actionMeta(l.action).label, l.role].join(" ").toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.at) - new Date(a.at));
  }

  function stats() {
    const logs = App().state.logs;
    const today = new Date();
    const startToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
    return {
      total: logs.length,
      edits: logs.filter((l) => l.action === "edit_tugas").length,
      corrections: logs.filter((l) => l.action === "koreksi_nilai").length,
      userChanges: logs.filter((l) => ["ubah_user", "tambah_user", "impor_user", "reset_akses"].includes(l.action)).length,
      today: logs.filter((l) => new Date(l.at).getTime() >= startToday).length,
    };
  }

  function statsHTML() {
    const s = stats();
    return `
      <div class="stat-card s-blue">
        <div class="sc-label">${UI.icon("history", 13)} Total Entri Audit</div>
        <div class="sc-value tnum">${s.total}</div>
        <div class="sc-sub">${s.today} aktivitas tercatat hari ini</div>
      </div>
      <div class="stat-card s-orange">
        <div class="sc-label">${UI.icon("edit", 13)} Edit Tugas</div>
        <div class="sc-value tnum">${s.edits}</div>
        <div class="sc-sub">Perubahan oleh admin &amp; guru</div>
      </div>
      <div class="stat-card s-violet">
        <div class="sc-label">${UI.icon("chart", 13)} Koreksi Nilai</div>
        <div class="sc-value tnum">${s.corrections}</div>
        <div class="sc-sub">Seluruhnya disertai alasan</div>
      </div>
      <div class="stat-card s-green">
        <div class="sc-label">${UI.icon("users", 13)} Perubahan Pengguna</div>
        <div class="sc-value tnum">${s.userChanges}</div>
        <div class="sc-sub">Tambah, ubah, impor, reset akses</div>
      </div>`;
  }

  function rowsHTML(list) {
    if (!list.length) {
      return `<tr><td colspan="5" class="table-empty">${UI.emptyState("search", "Tidak ada log yang cocok", "Ubah jenis aksi, rentang waktu, atau kata kunci pencarian.")}</td></tr>`;
    }
    return list
      .map(
        (l) => `
      <tr data-log-id="${l.id}">
        <td>
          <div class="audit-time">
            <strong>${U.fmtDate(l.at)}</strong>
            <span>${U.fmtTime(l.at)} WIB · ${U.fmtRelative(l.at)}</span>
          </div>
        </td>
        <td>
          <div class="cell-user" style="min-width:160px;">
            ${UI.avatar(l.actor, "xs")}
            <div class="cell-copy">
              <strong style="font-size:11.4px;">${esc(l.actor)}</strong>
              ${roleChip(l.role)}
            </div>
          </div>
        </td>
        <td>
          <div style="display:flex;flex-direction:column;gap:3px;align-items:flex-start;">
            ${actionBadge(l.action)}
            <span style="font-size:9.6px;color:#94a3b8;">${esc(l.target || "—")}</span>
          </div>
        </td>
        <td><div class="audit-summary">${esc(l.summary)}</div></td>
        <td class="actions-col">
          <button class="icon-btn" data-log-action="detail" title="Lihat detail audit" aria-label="Detail log ${esc(l.id)}">${UI.icon("eye", 15)}</button>
        </td>
      </tr>`
      )
      .join("");
  }

  function footHTML(list) {
    return `<span>Menampilkan <strong>${list.length}</strong> dari <strong>${App().state.logs.length}</strong> entri audit</span>
      <span class="page-size">${UI.icon("lock", 12)} Log bersifat append-only · retensi 180 hari</span>`;
  }

  function render() {
    const ui = App().state.ui.audit;
    const list = filteredLogs();
    const dateStr = new Intl.DateTimeFormat("id-ID", {
      weekday: "long", day: "numeric", month: "long", year: "numeric",
    }).format(new Date());
    const actionOptions = Object.keys(ACTION_META)
      .map((key) => `<option value="${key}" ${ui.action === key ? "selected" : ""}>${ACTION_META[key].label}</option>`)
      .join("");

    return `
      <section class="page-head">
        <div>
          <span class="head-kicker">${UI.icon("history", 13)} Transparansi sistem · ${esc(dateStr)}</span>
          <h2>Log Aktivitas / Audit</h2>
          <p>Jejak perubahan penting lintas peran — siapa, kapan, apa yang berubah, dan alasannya — sebagai sumber kebenaran bersama.</p>
        </div>
        <div class="page-head-actions">
          <button class="btn btn-ghost" data-log-action="policy">${UI.icon("shield", 16)} Kebijakan audit</button>
          <button class="btn btn-primary" data-log-action="export">${UI.icon("download", 16)} Ekspor log</button>
        </div>
      </section>

      <div class="grade-stats" id="auditStats">${statsHTML()}</div>

      <div class="panel table-panel">
        <div class="toolbar">
          <div class="toolbar-left">
            <div class="search-field">
              <span data-icon="search"></span>
              <input type="search" id="auditSearch" placeholder="Cari aktor, ringkasan, atau target perubahan…" value="${esc(ui.search)}" aria-label="Cari log audit" />
            </div>
            <label class="select-field">
              <span data-icon="filter"></span>
              <select id="auditActionFilter" aria-label="Filter jenis aksi">
                <option value="all">Semua jenis aksi</option>
                ${actionOptions}
              </select>
            </label>
            <label class="select-field">
              <span data-icon="calendar"></span>
              <select id="auditRangeFilter" aria-label="Filter rentang waktu">
                <option value="all" ${(ui.range || "all") === "all" ? "selected" : ""}>Semua waktu</option>
                <option value="today" ${ui.range === "today" ? "selected" : ""}>Hari ini</option>
                <option value="7d" ${ui.range === "7d" ? "selected" : ""}>7 hari terakhir</option>
                <option value="30d" ${ui.range === "30d" ? "selected" : ""}>30 hari terakhir</option>
              </select>
            </label>
          </div>
          <div class="toolbar-right">
            <span class="audit-count"><i></i> Audit log aktif</span>
          </div>
        </div>

        <div class="table-scroll">
          <table class="data-table" style="min-width:980px;">
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Aktor</th>
                <th>Jenis Aksi</th>
                <th>Ringkasan Perubahan</th>
                <th class="actions-col">Detail</th>
              </tr>
            </thead>
            <tbody id="auditTableBody">${rowsHTML(list)}</tbody>
          </table>
        </div>
        <div class="table-foot" id="auditTableFoot">${footHTML(list)}</div>
      </div>`;
  }

  function refresh(root) {
    const list = filteredLogs();
    const tbody = root.querySelector("#auditTableBody");
    const foot = root.querySelector("#auditTableFoot");
    if (tbody) tbody.innerHTML = rowsHTML(list);
    if (foot) foot.innerHTML = footHTML(list);
    Icons.hydrate(tbody);
  }

  function openDetail(logId) {
    const log = App().state.logs.find((l) => l.id === logId);
    if (!log) return;
    const m = actionMeta(log.action);
    UI.modal.open({
      title: "Detail Entri Audit",
      subtitle: "Catatan permanen perubahan sistem.",
      eyebrow: "Audit trail",
      icon: m.icon,
      tone: m.tone === "slate" ? "navy" : m.tone,
      size: "md",
      body: `
        <div class="detail-spotlight">
          ${UI.avatar(log.actor, "lg")}
          <div class="spot-copy">
            <strong>${esc(log.actor)}</strong>
            <span>${esc(log.role)}</span>
            <div class="detail-chips">${actionBadge(log.action)}${roleChip(log.role)}</div>
          </div>
          <div class="audit-time" style="text-align:right;min-width:0;">
            <strong>${U.fmtDate(log.at)}</strong>
            <span>${U.fmtTime(log.at)} WIB</span>
          </div>
        </div>
        <div class="form-grid">
          <div class="form-field"><label>ID Entri</label><div class="chip">${esc(log.id)}</div></div>
          <div class="form-field"><label>Target perubahan</label><div class="chip">${esc(log.target || "—")}</div></div>
          <div class="form-field span-2"><label>Ringkasan perubahan</label>
            <div class="note-box" style="margin-top:0;">${esc(log.summary)}</div>
          </div>
          <div class="form-field"><label>Waktu relatif</label><div class="chip">${esc(U.fmtRelative(log.at))}</div></div>
          <div class="form-field"><label>Sumber perangkat</label><div class="chip">Web · Chrome · Linux</div></div>
        </div>
        <div class="form-note section-gap">${UI.icon("shield", 16)}<span>Entri audit tidak dapat diubah atau dihapus dari antarmuka. Pada implementasi server, gunakan tabel append-only dan akses baca khusus admin.</span></div>`,
      footer: `<button class="btn btn-ghost" data-close>Tutup</button>`,
    });
  }

  function openPolicy() {
    UI.modal.open({
      title: "Kebijakan Audit & Retensi",
      subtitle: "Aturan pencatatan perubahan pada SIFORA.",
      icon: "shield",
      tone: "navy",
      size: "md",
      body: `
        <div class="followup-list">
          <div class="followup-item">
            <span class="followup-icon tone-blue-soft">${UI.icon("edit", 16)}</span>
            <div class="followup-copy"><strong>Edit tugas oleh Super Admin</strong><p>Tenggat, judul, instruksi, dan status dicatat beserta catatan perubahan wajib. Guru melihat penanda perubahan pada tugas.</p></div>
          </div>
          <div class="followup-item">
            <span class="followup-icon tone-violet-soft">${UI.icon("chart", 16)}</span>
            <div class="followup-copy"><strong>Koreksi nilai</strong><p>Nilai sebelum dan sesudah, aktor, waktu, serta alasan perubahan tersimpan permanen dan dapat ditelusuri.</p></div>
          </div>
          <div class="followup-item">
            <span class="followup-icon tone-green-soft">${UI.icon("users", 16)}</span>
            <div class="followup-copy"><strong>Perubahan akun &amp; penugasan</strong><p>Pembuatan, penonaktifan, reset akses, impor massal, dan perubahan kelas/mapel tercatat lengkap.</p></div>
          </div>
          <div class="followup-item">
            <span class="followup-icon tone-orange-soft">${UI.icon("clock", 16)}</span>
            <div class="followup-copy"><strong>Retensi &amp; akses</strong><p>Log disimpan minimal 180 hari. Hanya Super Admin yang dapat membaca seluruh entri; guru dan murid hanya melihat perubahan relevan pada data mereka.</p></div>
          </div>
        </div>`,
      footer: `<button class="btn btn-ghost" data-close>Tutup</button>`,
    });
  }

  function exportLogs() {
    const list = filteredLogs();
    if (!list.length) {
      UI.toast("Tidak ada log untuk diekspor pada filter saat ini.", { title: "Data kosong", type: "warn" });
      return;
    }
    const rows = [
      ["Waktu", "Aktor", "Peran", "Jenis Aksi", "Target", "Ringkasan"],
      ...list.map((l) => [U.fmtDateTime(l.at), l.actor, l.role, actionMeta(l.action).label, l.target, l.summary]),
    ];
    U.downloadCsv(`audit-log-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    App().addLog({
      action: "ekspor_data",
      summary: `Mengekspor ${list.length} entri audit log ke berkas CSV.`,
      target: "Laporan · Audit",
    });
    UI.toast(`${list.length} entri audit diekspor.`, { title: "Ekspor selesai" });
    App().renderPage();
  }

  function mount(root) {
    root.addEventListener("input", (e) => {
      if (e.target.id !== "auditSearch") return;
      App().state.ui.audit.search = e.target.value;
      refresh(root);
    });

    root.addEventListener("change", (e) => {
      if (e.target.id === "auditActionFilter") {
        App().state.ui.audit.action = e.target.value;
        refresh(root);
      }
      if (e.target.id === "auditRangeFilter") {
        App().state.ui.audit.range = e.target.value;
        refresh(root);
      }
    });

    root.addEventListener("click", (e) => {
      const actionBtn = e.target.closest("[data-log-action]");
      if (actionBtn) {
        const action = actionBtn.dataset.logAction;
        if (action === "export") return exportLogs();
        if (action === "policy") return openPolicy();
        if (action === "detail") {
          const row = actionBtn.closest("[data-log-id]");
          if (row) return openDetail(row.dataset.logId);
        }
      }
      const row = e.target.closest("[data-log-id]");
      if (row && e.target.closest("td")) openDetail(row.dataset.logId);
    });
  }

  window.Pages = window.Pages || {};
  window.Pages.audit = { render, mount };
})(window);
