/* ============================================================
   SIFORA — Halaman 2: Manajemen Pengguna (Guru & Murid)
   ============================================================ */
(function (window) {
  "use strict";
  const U = window.SFUtils;
  const { esc } = U;
  const App = () => window.App;

  const roleLabel = { all: "Semua", guru: "Guru", murid: "Murid" };

  function filteredUsers() {
    const { role, search, status } = App().state.ui.users;
    const q = search.trim().toLowerCase();
    return App()
      .state.users.filter((u) => {
        if (role !== "all" && u.role !== role) return false;
        if (status !== "all" && u.status !== status) return false;
        if (!q) return true;
        return [u.name, u.email, u.nip, u.nis, App().className(u.classId)]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q));
      })
      .sort((a, b) => {
        if (a.role !== b.role) return a.role === "guru" ? -1 : 1;
        return a.name.localeCompare(b.name, "id");
      });
  }

  function summary() {
    const users = App().state.users;
    return {
      total: users.length,
      guru: users.filter((u) => u.role === "guru").length,
      murid: users.filter((u) => u.role === "murid").length,
      pending: users.filter((u) => u.status !== "active").length,
    };
  }

  function statsHTML() {
    const s = summary();
    return `
      <div class="stat-mini">
        <span class="stat-icon tone-blue-soft">${UI.icon("users", 17)}</span>
        <div><strong>${s.total}</strong><span>Total pengguna</span></div>
      </div>
      <div class="stat-mini">
        <span class="stat-icon tone-violet-soft">${UI.icon("userPlus", 17)}</span>
        <div><strong>${s.guru}</strong><span>Akun guru</span></div>
      </div>
      <div class="stat-mini">
        <span class="stat-icon tone-green-soft">${UI.icon("school", 17)}</span>
        <div><strong>${s.murid}</strong><span>Akun murid</span></div>
      </div>
      <div class="stat-mini">
        <span class="stat-icon tone-orange-soft">${UI.icon("lock", 17)}</span>
        <div><strong>${s.pending}</strong><span>Nonaktif / menunggu</span></div>
      </div>`;
  }

  function assignmentCell(u) {
    if (u.role === "guru") {
      const list = u.assignments || [];
      if (!list.length) return `<span class="chip" style="color:#c2410c;background:#fff7ed;border-color:#fed7aa;">Belum ditugaskan</span>`;
      const shown = list.slice(0, 2).map(
        (a) => `<span class="chip">${UI.icon("book", 12)}${esc(App().className(a.classId))} · ${esc(App().subjectName(a.subject))}</span>`
      );
      return `<div class="chip-stack">${shown.join("")}${list.length > 2 ? `<span class="chip">+${list.length - 2} lainnya</span>` : ""}</div>`;
    }
    return `<div class="chip-stack">
      <span class="chip" style="color:#173768;background:#eef2f8;border-color:#dbe4f3;">${UI.icon("school", 12)}${esc(App().className(u.classId))}</span>
      <span class="chip">${esc(u.nis || "—")}</span>
    </div>`;
  }

  function rowsHTML(list) {
    if (!list.length) {
      return `<tr><td colspan="6" class="table-empty">${UI.emptyState("search", "Pengguna tidak ditemukan", "Coba ubah kata kunci pencarian, peran, atau filter status akun.")}</td></tr>`;
    }
    return list
      .map(
        (u) => `
      <tr data-user-id="${u.id}">
        <td>
          <div class="cell-user">
            ${UI.avatar(u, "md")}
            <div class="cell-copy">
              <strong>${esc(u.name)}</strong>
              <span>${esc(u.email)}</span>
            </div>
          </div>
        </td>
        <td>${UI.roleBadge(u.role)}</td>
        <td>${assignmentCell(u)}</td>
        <td>${UI.statusBadge(u.status)}</td>
        <td>
          <div class="cell-sub">
            <strong>${u.lastActive ? U.fmtRelative(u.lastActive) : "Belum pernah"}</strong>
            <span>${u.role === "guru" ? "NIP " + esc(u.nip || "—") : "NIS " + esc(u.nis || "—")}</span>
          </div>
        </td>
        <td class="actions-col">
          <div class="row-actions">
            <button class="icon-btn" data-user-action="edit" title="Edit pengguna" aria-label="Edit ${esc(u.name)}">${UI.icon("edit", 15)}</button>
            <button class="icon-btn" data-user-action="assign" title="Penugasan kelas / mapel" aria-label="Atur penugasan ${esc(u.name)}">${UI.icon("layers", 15)}</button>
            <button class="icon-btn" data-user-action="reset" title="Reset akses" aria-label="Reset akses ${esc(u.name)}">${UI.icon("key", 15)}</button>
            <button class="icon-btn ${u.status === "active" ? "danger" : ""}" data-user-action="toggle" title="${u.status === "active" ? "Nonaktifkan akun" : "Aktifkan akun"}" aria-label="${u.status === "active" ? "Nonaktifkan" : "Aktifkan"} ${esc(u.name)}">${UI.icon("power", 15)}</button>
          </div>
        </td>
      </tr>`
      )
      .join("");
  }

  function footHTML(list) {
    const total = filteredUsers().length;
    return `<span>Menampilkan <strong>${list.length}</strong> dari <strong>${total}</strong> pengguna terfilter</span>
      <span class="page-size">${UI.icon("shield", 12)} Data demo tersimpan di peramban</span>`;
  }

  function render() {
    const s = summary();
    const ui = App().state.ui.users;
    const tabs = [
      ["all", "Semua", s.total],
      ["guru", "Guru", s.guru],
      ["murid", "Murid", s.murid],
    ]
      .map(
        ([key, label, count]) => `<button class="tab-pill ${ui.role === key ? "is-active" : ""}" data-role-tab="${key}">${label}<span class="count">${count}</span></button>`
      )
      .join("");

    const statusOptions = [
      ["all", "Semua status"],
      ["active", "Aktif"],
      ["pending", "Menunggu aktivasi"],
      ["inactive", "Nonaktif"],
    ]
      .map(([v, t]) => `<option value="${v}" ${ui.status === v ? "selected" : ""}>${t}</option>`)
      .join("");

    const list = filteredUsers();

    return `
      <section class="page-head">
        <div>
          <span class="head-kicker">${UI.icon("users", 13)} Pusat akun · ${U.fmtNum(s.total)} pengguna</span>
          <h2>Manajemen Pengguna</h2>
          <p>Kelola akun guru dan murid, atur penugasan kelas/mata pelajaran, serta kendalikan status akses dalam satu tempat.</p>
        </div>
        <div class="page-head-actions">
          <button class="btn btn-ghost" data-user-action="export">${UI.icon("download", 16)} Ekspor pengguna</button>
          <button class="btn btn-primary" data-user-action="add">${UI.icon("plus", 16)} Tambah Pengguna</button>
        </div>
      </section>

      <div class="user-stats">${statsHTML()}</div>

      <div class="panel table-panel">
        <div class="toolbar">
          <div class="toolbar-left">
            <div class="tab-pills" role="tablist" aria-label="Filter peran">${tabs}</div>
            <div class="search-field ${ui.search ? "has-value" : ""}">
              <span data-icon="search"></span>
              <input type="search" id="userSearch" placeholder="Cari nama, email, NIS, atau NIP…" value="${esc(ui.search)}" aria-label="Cari pengguna" />
              <button class="search-clear" data-user-action="clear-search" aria-label="Bersihkan pencarian">${UI.icon("close", 12)}</button>
            </div>
          </div>
          <div class="toolbar-right">
            <label class="select-field">
              <span data-icon="filter"></span>
              <select id="userStatusFilter" aria-label="Filter status akun">${statusOptions}</select>
            </label>
            <button class="btn btn-ghost btn-sm" data-user-action="import">${UI.icon("upload", 14)} Impor daftar</button>
            <button class="btn btn-primary btn-sm" data-user-action="add">${UI.icon("plus", 14)} Tambah</button>
          </div>
        </div>

        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>Nama Pengguna</th>
                <th>Peran</th>
                <th>Kelas / Mapel</th>
                <th>Status</th>
                <th>Terakhir Aktif</th>
                <th class="actions-col">Aksi</th>
              </tr>
            </thead>
            <tbody id="userTableBody">${rowsHTML(list)}</tbody>
          </table>
        </div>
        <div class="table-foot" id="userTableFoot">${footHTML(list)}</div>
      </div>`;
  }

  function refreshTable(root) {
    const list = filteredUsers();
    const tbody = root.querySelector("#userTableBody");
    const foot = root.querySelector("#userTableFoot");
    if (tbody) tbody.innerHTML = rowsHTML(list);
    if (foot) foot.innerHTML = footHTML(list);
    Icons.hydrate(tbody);
  }

  function fieldValue(id) {
    return document.getElementById(id)?.value?.trim() || "";
  }

  function openUserModal(userId = null) {
    const isEdit = Boolean(userId);
    const user = isEdit ? App().getUser(userId) : null;
    if (isEdit && !user) return;

    const classes = window.SF_DATA.classes;
    const subjects = window.SF_DATA.subjects;
    const isGuru = user ? user.role === "guru" : false;
    const currentClass = user?.classId || "";

    const body = `
      <form id="userForm" novalidate>
        <div class="form-grid">
          <div class="form-field span-2">
            <label for="ufName">Nama lengkap <span class="req">*</span></label>
            <input class="input" id="ufName" name="name" placeholder="Contoh: Ratna Dewi, S.Kom" value="${esc(user?.name || "")}" required />
          </div>
          <div class="form-field">
            <label for="ufEmail">Email sekolah <span class="req">*</span></label>
            <input class="input" id="ufEmail" name="email" type="email" placeholder="nama@sifora.sch.id" value="${esc(user?.email || "")}" required />
          </div>
          <div class="form-field">
            <label for="ufPhone">No. WhatsApp</label>
            <input class="input" id="ufPhone" name="phone" placeholder="0812-3456-7890" value="${esc(user?.phone || "")}" />
          </div>
          <div class="form-field">
            <label for="ufRole">Peran akun <span class="req">*</span></label>
            <select class="select" id="ufRole" name="role" ${isEdit ? "disabled" : ""}>
              <option value="murid" ${!user || user.role === "murid" ? "selected" : ""}>Murid</option>
              <option value="guru" ${user?.role === "guru" ? "selected" : ""}>Guru</option>
            </select>
            ${isEdit ? `<span class="field-help">Peran tidak dapat diubah saat edit. Nonaktifkan lalu buat akun baru bila perlu.</span>` : ""}
          </div>
          <div class="form-field">
            <label for="ufStatus">Status akun <span class="req">*</span></label>
            <select class="select" id="ufStatus" name="status">
              <option value="active" ${!user || user.status === "active" ? "selected" : ""}>Aktif</option>
              <option value="pending" ${user?.status === "pending" ? "selected" : ""}>Menunggu aktivasi</option>
              <option value="inactive" ${user?.status === "inactive" ? "selected" : ""}>Nonaktif</option>
            </select>
          </div>
          <div class="form-field" id="ufIdField">
            <label for="ufIdentity" id="ufIdentityLabel">${(user?.role || "murid") === "guru" ? "NIP" : "NIS"}</label>
            <input class="input" id="ufIdentity" name="identity" placeholder="${(user?.role || "murid") === "guru" ? "18 digit NIP" : "Nomor induk siswa"}" value="${esc(user?.nip || user?.nis || "")}" />
          </div>
          <div class="form-field student-only ${isGuru ? "hidden" : ""}" id="ufStudentClassField">
            <label for="ufClass">Kelas <span class="req">*</span></label>
            <select class="select" id="ufClass" name="classId">
              <option value="">Pilih kelas</option>
              ${classes.map((c) => `<option value="${c.id}" ${currentClass === c.id ? "selected" : ""}>${esc(c.name)} — ${esc(c.program)}</option>`).join("")}
            </select>
          </div>
        </div>

        ${
          isEdit
            ? ""
            : `<div class="form-divider" id="ufTeacherDivider">Penugasan awal (opsional)</div>
        <div class="form-grid teacher-only" id="ufTeacherAssign" style="display:none;">
          <div class="form-field">
            <label for="ufAssignClass">Kelas diampu</label>
            <select class="select" id="ufAssignClass">
              <option value="">Pilih kelas</option>
              ${classes.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}
            </select>
          </div>
          <div class="form-field">
            <label for="ufAssignSubject">Mata pelajaran</label>
            <select class="select" id="ufAssignSubject">
              <option value="">Pilih mapel</option>
              ${subjects.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("")}
            </select>
          </div>
          <div class="form-field span-2"><span class="field-help">Penugasan tambahan dapat diatur melalui tombol <strong>Penugasan Kelas</strong> pada tabel pengguna.</span></div>
        </div>`
        }

        <div class="form-note section-gap">${UI.icon("info", 16)}<span>Pastikan email belum pernah terdaftar. Sistem akan menolak email duplikat untuk mencegah akun ganda.</span></div>
      </form>`;

    UI.modal.open({
      title: isEdit ? "Edit Pengguna" : "Tambah Pengguna Baru",
      subtitle: isEdit ? "Perbarui data akun dan status akses pengguna." : "Buat akun guru atau murid beserta penugasan awalnya.",
      eyebrow: isEdit ? "Manajemen akun" : "Akun baru",
      icon: isEdit ? "edit" : "userPlus",
      tone: isEdit ? "violet" : "blue",
      size: "lg",
      body,
      footer: `
        <button class="btn btn-ghost" data-close>Batal</button>
        <button class="btn btn-primary" type="submit" form="userForm">${UI.icon("check", 16)} ${isEdit ? "Simpan Perubahan" : "Buat Akun"}</button>`,
      onMount: (h) => {
        const form = h.root.querySelector("#userForm");
        const roleSel = h.root.querySelector("#ufRole");
        const studentField = h.root.querySelector("#ufStudentClassField");
        const teacherAssign = h.root.querySelector("#ufTeacherAssign");
        const teacherDivider = h.root.querySelector("#ufTeacherDivider");
        const identityLabel = h.root.querySelector("#ufIdentityLabel");

        const syncRole = () => {
          const role = roleSel.value;
          const editingRole = isEdit ? user.role : role;
          studentField.classList.toggle("hidden", editingRole === "guru");
          studentField.style.display = editingRole === "guru" ? "none" : "";
          if (teacherAssign) teacherAssign.style.display = editingRole === "guru" ? "" : "none";
          if (teacherDivider) teacherDivider.style.display = editingRole === "guru" ? "" : "none";
          if (identityLabel) identityLabel.textContent = role === "guru" ? "NIP" : "NIS";
        };
        syncRole();
        roleSel?.addEventListener("change", syncRole);

        form.addEventListener("submit", (e) => {
          e.preventDefault();
          const name = fieldValue("ufName");
          const email = fieldValue("ufEmail").toLowerCase();
          const phone = fieldValue("ufPhone");
          const role = isEdit ? user.role : roleSel.value;
          const status = fieldValue("ufStatus");
          const identity = fieldValue("ufIdentity");
          const classId = fieldValue("ufClass");

          if (!name || !email) {
            UI.toast("Nama dan email wajib diisi.", { title: "Data belum lengkap", type: "warn" });
            return;
          }
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            UI.toast("Format email tidak valid.", { title: "Periksa email", type: "warn" });
            return;
          }
          const duplicate = App().state.users.find((x) => x.email.toLowerCase() === email && x.id !== userId);
          if (duplicate) {
            UI.toast(`Email sudah digunakan oleh ${duplicate.name}.`, { title: "Email duplikat", type: "error" });
            return;
          }
          if (role === "murid" && !classId) {
            UI.toast("Pilih kelas untuk akun murid.", { title: "Kelas wajib diisi", type: "warn" });
            return;
          }

          if (isEdit) {
            Object.assign(user, {
              name, email, phone, status,
              nip: role === "guru" ? identity || user.nip : user.nip,
              nis: role === "murid" ? identity || user.nis : user.nis,
              classId: role === "murid" ? classId : user.classId,
            });
            App().addLog({
              action: "ubah_user",
              summary: `Memperbarui data akun ${user.name} (${role === "guru" ? "Guru" : "Murid"}) — status: ${status === "active" ? "Aktif" : status === "pending" ? "Menunggu aktivasi" : "Nonaktif"}.`,
              target: `Pengguna · ${role === "guru" ? "Guru" : "Murid"}`,
            });
            UI.toast(`Data ${user.name} berhasil diperbarui.`, { title: "Perubahan disimpan" });
          } else {
            const newUser = {
              id: U.uid("u"),
              role,
              name,
              email,
              phone,
              status,
              joined: new Date().toISOString().slice(0, 10),
              lastActive: null,
            };
            if (role === "guru") {
              newUser.nip = identity;
              const ac = fieldValue("ufAssignClass");
              const as = fieldValue("ufAssignSubject");
              newUser.assignments = ac && as ? [{ classId: ac, subject: as }] : [];
            } else {
              newUser.nis = identity || `2425${String(App().state.users.length + 1).padStart(4, "0")}`;
              newUser.classId = classId;
            }
            App().state.users.push(newUser);
            App().syncClassTotals();
            App().addLog({
              action: "tambah_user",
              summary: `Menambahkan akun ${role === "guru" ? "guru" : "murid"} baru "${name}"${role === "murid" ? ` ke kelas ${App().className(classId)}` : ""}.`,
              target: `Pengguna · ${role === "guru" ? "Guru" : "Murid"}`,
            });
            UI.toast(`Akun ${name} berhasil dibuat.`, { title: "Pengguna ditambahkan" });
          }
          App().refreshMeta();
          h.close();
          App().renderPage();
        });
      },
    });
  }

  function openAssignModal(userId) {
    const user = App().getUser(userId);
    if (!user) return;
    const isGuru = user.role === "guru";

    let body = "";
    if (isGuru) {
      const grouped = window.SF_DATA.classes
        .map((c) => {
          const combos = (window.SF_DATA.classSubjects[c.id] || [])
            .map(({ subject, teacher }) => {
              const checked = (user.assignments || []).some((a) => a.classId === c.id && a.subject === subject);
              const holder = teacher !== user.id ? App().getUser(teacher) : null;
              return `
                <label class="check-line" style="padding:6px 0; border-bottom:1px dashed #eef2f7;">
                  <input type="checkbox" name="assign" value="${c.id}|${subject}" ${checked ? "checked" : ""} ${holder ? "disabled" : ""} />
                  <span style="flex:1;">
                    <strong style="font-size:11.6px;">${esc(App().subjectName(subject))}</strong>
                    ${holder ? `<span style="display:block;font-size:10px;color:#94a3b8;">Sudah diampu ${esc(holder.name)}</span>` : `<span style="display:block;font-size:10px;color:#94a3b8;">${esc(c.name)}</span>`}
                  </span>
                  ${holder ? `<span class="badge badge-slate soft">Terisi</span>` : checked ? `<span class="badge badge-green soft">Diampu</span>` : ""}
                </label>`;
            })
            .join("");
          return `<div style="margin-bottom:12px;">
            <div class="form-divider" style="margin:0 0 4px;">${esc(c.name)}</div>
            ${combos}
          </div>`;
        })
        .join("");

      body = `
        <div class="detail-spotlight">
          ${UI.avatar(user, "lg")}
          <div class="spot-copy">
            <strong>${esc(user.name)}</strong>
            <span>${esc(user.email)}</span>
            <div class="detail-chips">${UI.roleBadge("guru")}<span class="chip">NIP ${esc(user.nip || "—")}</span></div>
          </div>
        </div>
        <div class="help-banner">${UI.icon("info", 17)}<span>Centang kelas &amp; mapel yang diampu. Kombinasi yang sudah dipegang guru lain dinonaktifkan agar hak akses tidak tumpang tindih.</span></div>
        <div style="margin-top:12px; max-height:340px; overflow:auto; padding-right:2px;">${grouped}</div>`;
    } else {
      const options = window.SF_DATA.classes
        .map((c) => `<option value="${c.id}" ${user.classId === c.id ? "selected" : ""}>${esc(c.name)} — ${esc(c.program)}</option>`)
        .join("");
      const counts = window.SF_DATA.classes
        .map((c) => ({ name: c.name, n: App().classStudents(c.id).length }))
        .map((c) => `<span class="chip">${esc(c.name)}: ${c.n} murid</span>`)
        .join("");
      body = `
        <div class="detail-spotlight">
          ${UI.avatar(user, "lg")}
          <div class="spot-copy">
            <strong>${esc(user.name)}</strong>
            <span>${esc(user.email)}</span>
            <div class="detail-chips">${UI.roleBadge("murid")}<span class="chip">NIS ${esc(user.nis || "—")}</span></div>
          </div>
        </div>
        <div class="form-field">
          <label for="assignClassSelect">Kelas murid <span class="req">*</span></label>
          <select class="select" id="assignClassSelect">${options}</select>
          <span class="field-help">Memindahkan murid akan membuat materi dan tugas kelas baru langsung tersedia di dashboard murid.</span>
        </div>
        <div class="form-divider">Jumlah murid per kelas</div>
        <div class="chip-stack">${counts}</div>
        <div class="form-note section-gap">${UI.icon("info", 16)}<span>Riwayat nilai pada kelas sebelumnya tetap tersimpan untuk keperluan audit.</span></div>`;
    }

    UI.modal.open({
      title: isGuru ? "Penugasan Kelas & Mapel" : "Penugasan Kelas Murid",
      subtitle: isGuru ? "Atur hak akses mengajar guru pada kelas dan mata pelajaran." : "Tentukan kelas tempat murid mengikuti pembelajaran.",
      eyebrow: "Penugasan",
      icon: "layers",
      tone: "violet",
      size: isGuru ? "lg" : "md",
      body,
      footer: `
        <button class="btn btn-ghost" data-close>Batal</button>
        <button class="btn btn-primary" id="assignSave">${UI.icon("check", 16)} Simpan Penugasan</button>`,
      onMount: (h) => {
        h.root.querySelector("#assignSave").addEventListener("click", () => {
          if (isGuru) {
            const checked = Array.from(h.root.querySelectorAll('input[name="assign"]:checked')).map((el) => {
              const [classId, subject] = el.value.split("|");
              return { classId, subject };
            });
            user.assignments = checked;
            App().addLog({
              action: "ubah_user",
              summary: `Memperbarui penugasan ${user.name}: ${checked.length} kelas-mapel diampu.`,
              target: "Pengguna · Guru",
            });
            UI.toast(`Penugasan ${user.name} diperbarui (${checked.length} kelas-mapel).`, { title: "Penugasan disimpan" });
          } else {
            const classId = h.root.querySelector("#assignClassSelect").value;
            const before = App().className(user.classId);
            user.classId = classId;
            App().syncClassTotals();
            App().addLog({
              action: "ubah_user",
              summary: `Memindahkan murid ${user.name} dari ${before} ke ${App().className(classId)}.`,
              target: "Pengguna · Murid",
            });
            UI.toast(`${user.name} kini terdaftar di ${App().className(classId)}.`, { title: "Kelas diperbarui" });
          }
          App().refreshMeta();
          h.close();
          App().renderPage();
        });
      },
    });
  }

  function resetAccess(userId) {
    const user = App().getUser(userId);
    if (!user) return;
    UI.confirm({
      title: "Reset akses pengguna?",
      message: `Tautan pengaturan ulang kata sandi akan dikirim ke <strong>${esc(user.email)}</strong>. Kata sandi lama tidak dapat digunakan setelah proses ini selesai.`,
      confirmText: "Kirim tautan reset",
      tone: "danger",
      icon: "key",
      onConfirm: () => {
        App().addLog({
          action: "reset_akses",
          summary: `Mengirim tautan reset kata sandi untuk akun ${user.name} (${user.email}).`,
          target: `Akses · ${user.role === "guru" ? "Guru" : "Murid"}`,
        });
        App().refreshMeta();
        UI.toast(`Tautan reset telah disiapkan untuk ${user.email}.`, { title: "Reset akses", type: "info" });
      },
    });
  }

  function toggleStatus(userId) {
    const user = App().getUser(userId);
    if (!user) return;
    const activating = user.status !== "active";
    UI.confirm({
      title: activating ? "Aktifkan akun pengguna?" : "Nonaktifkan akun pengguna?",
      message: activating
        ? `<strong>${esc(user.name)}</strong> akan dapat kembali mengakses SIFORA sesuai perannya.`
        : `<strong>${esc(user.name)}</strong> tidak akan dapat masuk ke SIFORA. Data nilai dan riwayat belajarnya tetap tersimpan.`,
      confirmText: activating ? "Aktifkan akun" : "Nonaktifkan akun",
      tone: activating ? "primary" : "danger",
      icon: activating ? "checkCircle" : "power",
      onConfirm: () => {
        user.status = activating ? "active" : "inactive";
        App().addLog({
          action: "ubah_user",
          summary: `${activating ? "Mengaktifkan" : "Menonaktifkan"} akun ${user.name} (${user.role === "guru" ? "Guru" : "Murid"}).`,
          target: `Pengguna · ${user.role === "guru" ? "Guru" : "Murid"}`,
        });
        App().refreshMeta();
        App().renderPage();
        UI.toast(`${user.name} ${activating ? "diaktifkan" : "dinonaktifkan"}.`, { title: "Status diperbarui", type: activating ? "success" : "info" });
      },
    });
  }

  function exportUsers() {
    const list = filteredUsers();
    const rows = [
      ["Nama", "Email", "Peran", "NIP/NIS", "Kelas", "Penugasan Guru", "Status", "Terakhir Aktif"],
      ...list.map((u) => [
        u.name,
        u.email,
        u.role === "guru" ? "Guru" : "Murid",
        u.nip || u.nis || "",
        u.role === "murid" ? App().className(u.classId) : "",
        u.role === "guru" ? (u.assignments || []).map((a) => `${App().className(a.classId)} - ${App().subjectName(a.subject)}`).join("; ") : "",
        u.status === "active" ? "Aktif" : u.status === "pending" ? "Menunggu Aktivasi" : "Nonaktif",
        u.lastActive ? U.fmtDateTime(u.lastActive) : "Belum pernah",
      ]),
    ];
    U.downloadCsv(`pengguna-sifora-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    App().addLog({
      action: "ekspor_data",
      summary: `Mengekspor ${list.length} data pengguna ke berkas CSV.`,
      target: "Laporan · Pengguna",
    });
    UI.toast(`${list.length} baris data pengguna diekspor.`, { title: "Ekspor selesai" });
  }

  /* ---------------- Import CSV ---------------- */
  function openImportModal() {
    const body = `
      <div class="import-drop" id="importDrop">
        <div class="drop-icon">${UI.icon("upload", 22)}</div>
        <h4>Tarik &amp; lepas berkas CSV di sini</h4>
        <p>Atau pilih berkas dari perangkat. Maksimal 500 baris per impor.</p>
        <button class="btn btn-soft btn-sm" type="button" id="pickFile">${UI.icon("file", 14)} Pilih Berkas CSV</button>
        <input type="file" id="importFile" accept=".csv,text/csv" hidden />
      </div>
      <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; margin-top:12px;">
        <span class="field-help">Kolom wajib: <strong>nama, kelas</strong>. Kolom opsional: email, nis.</span>
        <button class="btn btn-ghost btn-sm" type="button" id="downloadTemplate">${UI.icon("download", 14)} Template</button>
      </div>
      <div id="importPreview"></div>
      <div class="form-note section-gap">${UI.icon("shield", 16)}<span>Impor demo hanya menambahkan data di sisi klien. Pada produksi, validasi &amp; duplikasi harus diperiksa kembali oleh server.</span></div>`;

    UI.modal.open({
      title: "Impor Daftar Pengguna",
      subtitle: "Tambahkan banyak akun murid sekaligus dari berkas CSV.",
      eyebrow: "Impor massal",
      icon: "upload",
      tone: "green",
      size: "md",
      body,
      footer: `
        <button class="btn btn-ghost" data-close>Batal</button>
        <button class="btn btn-primary" id="importRun" disabled>${UI.icon("upload", 16)} Impor Sekarang</button>`,
      onMount: (h) => {
        let parsed = [];
        const runBtn = h.root.querySelector("#importRun");
        const preview = h.root.querySelector("#importPreview");
        const fileInput = h.root.querySelector("#importFile");

        const template = () => {
          U.downloadCsv("template-impor-murid.csv", [
            ["nama", "email", "nis", "kelas"],
            ["Alya Safitri", "alya.safitri@siswa.sifora.sch.id", "24259901", "X RPL 1"],
            ["Bima Aditya", "bima.aditya@siswa.sifora.sch.id", "24259902", "X RPL 2"],
            ["Citra Melati", "citra.melati@siswa.sifora.sch.id", "24259903", "XI RPL 1"],
          ]);
          UI.toast("Template CSV berhasil diunduh.", { title: "Template siap", type: "info" });
        };

        const showPreview = () => {
          if (!parsed.length) {
            preview.innerHTML = "";
            runBtn.disabled = true;
            return;
          }
          const valid = parsed.filter((r) => r.valid);
          runBtn.disabled = !valid.length;
          preview.innerHTML = `
            <div class="import-preview">
              <div class="ip-head">
                <span>Pratinjau data · ${parsed.length} baris</span>
                <span>${valid.length} valid · ${parsed.length - valid.length} dilewati</span>
              </div>
              <div class="ip-body">
                ${parsed
                  .slice(0, 8)
                  .map(
                    (r) => `<div class="import-row">
                      <strong>${esc(r.name || "(tanpa nama)")}</strong>
                      <span>${esc(r.className || r.reason || "Kelas tidak dikenal")}</span>
                    </div>`
                  )
                  .join("")}
              </div>
            </div>`;
        };

        const parseFile = async (file) => {
          if (!file) return;
          if (!/\.csv$/i.test(file.name)) {
            UI.toast("Format berkas harus CSV.", { title: "Berkas tidak didukung", type: "error" });
            return;
          }
          const text = await file.text();
          const rows = U.parseCsv(text);
          if (rows.length < 2) {
            UI.toast("Berkas tidak memiliki baris data.", { title: "CSV kosong", type: "warn" });
            return;
          }
          const header = rows[0].map((h) => h.toLowerCase().trim());
          const idx = {
            nama: header.findIndex((h) => h === "nama" || h === "name"),
            email: header.findIndex((h) => h === "email"),
            nis: header.findIndex((h) => h === "nis" || h === "nip"),
            kelas: header.findIndex((h) => h === "kelas" || h === "class"),
          };
          if (idx.nama < 0 || idx.kelas < 0) {
            UI.toast("Header CSV harus memuat kolom nama dan kelas.", { title: "Header tidak sesuai", type: "error" });
            return;
          }
          const emailSet = new Set(App().state.users.map((u) => u.email.toLowerCase()));
          const seen = new Set();
          parsed = rows.slice(1).map((r, i) => {
            const name = (r[idx.nama] || "").trim();
            const rawClass = (r[idx.kelas] || "").trim();
            const cls = window.SF_DATA.classes.find((c) => c.name.toLowerCase() === rawClass.toLowerCase());
            let email = idx.email > -1 ? (r[idx.email] || "").trim().toLowerCase() : "";
            if (!email && name) email = `${name.toLowerCase().replace(/[^a-z\s]/g, "").replace(/\s+/g, ".")}@siswa.sifora.sch.id`;
            const nis = idx.nis > -1 ? (r[idx.nis] || "").trim() : `2425${String(9000 + i).slice(-4)}`;
            let reason = "";
            if (!name) reason = "Nama kosong";
            else if (!cls) reason = `Kelas "${rawClass}" tidak ditemukan`;
            else if (emailSet.has(email) || seen.has(email)) reason = "Email duplikat";
            if (email) seen.add(email);
            return { name, email, nis, className: cls?.name || rawClass, classId: cls?.id, valid: !reason, reason };
          });
          h.root.querySelector("#importDrop").innerHTML = `
            <div class="drop-icon">${UI.icon("checkCircle", 22)}</div>
            <h4>${esc(file.name)}</h4>
            <p>${parsed.length} baris terbaca. Periksa pratinjau sebelum mengimpor.</p>
            <button class="btn btn-ghost btn-sm" type="button" id="pickFileAgain">${UI.icon("refresh", 14)} Ganti berkas</button>`;
          h.root.querySelector("#pickFileAgain").addEventListener("click", () => fileInput.click());
          showPreview();
        };

        h.root.querySelector("#downloadTemplate").addEventListener("click", template);
        h.root.querySelector("#pickFile").addEventListener("click", () => fileInput.click());
        fileInput.addEventListener("change", () => parseFile(fileInput.files[0]));

        const drop = h.root.querySelector("#importDrop");
        ["dragenter", "dragover"].forEach((evt) =>
          drop.addEventListener(evt, (e) => {
            e.preventDefault();
            drop.style.borderColor = "#60a5fa";
            drop.style.background = "#f8fbff";
          })
        );
        ["dragleave", "drop"].forEach((evt) =>
          drop.addEventListener(evt, (e) => {
            e.preventDefault();
            drop.style.borderColor = "";
            drop.style.background = "";
          })
        );
        drop.addEventListener("drop", (e) => parseFile(e.dataTransfer.files[0]));
        drop.addEventListener("click", (e) => {
          if (!e.target.closest("button")) fileInput.click();
        });

        runBtn.addEventListener("click", () => {
          const valid = parsed.filter((r) => r.valid);
          if (!valid.length) return;
          valid.forEach((r, i) => {
            App().state.users.push({
              id: U.uid("imp"),
              role: "murid",
              name: r.name,
              email: r.email,
              nis: r.nis,
              classId: r.classId,
              status: "active",
              phone: "",
              joined: new Date().toISOString().slice(0, 10),
              lastActive: null,
            });
          });
          App().syncClassTotals();
          App().addLog({
            action: "impor_user",
            summary: `Mengimpor ${valid.length} akun murid dari berkas CSV${parsed.length > valid.length ? ` (${parsed.length - valid.length} baris dilewati)` : ""}.`,
            target: "Pengguna · Impor Massal",
          });
          App().refreshMeta();
          h.close();
          App().renderPage();
          UI.toast(`${valid.length} akun murid berhasil ditambahkan.`, { title: "Impor selesai" });
        });
      },
    });
  }

  function mount(root) {
    root.addEventListener("click", (e) => {
      const tab = e.target.closest("[data-role-tab]");
      if (tab) {
        App().state.ui.users.role = tab.dataset.roleTab;
        App().renderPage();
        return;
      }
      const actionBtn = e.target.closest("[data-user-action]");
      if (!actionBtn) return;
      const action = actionBtn.dataset.userAction;
      if (action === "add") return openUserModal();
      if (action === "import") return openImportModal();
      if (action === "export") return exportUsers();
      if (action === "clear-search") {
        App().state.ui.users.search = "";
        const input = root.querySelector("#userSearch");
        if (input) {
          input.value = "";
          input.closest(".search-field")?.classList.remove("has-value");
          input.focus();
        }
        refreshTable(root);
        return;
      }
      const row = actionBtn.closest("[data-user-id]");
      const id = row?.dataset.userId;
      if (!id) return;
      if (action === "edit") openUserModal(id);
      else if (action === "assign") openAssignModal(id);
      else if (action === "reset") resetAccess(id);
      else if (action === "toggle") toggleStatus(id);
    });

    root.addEventListener("input", (e) => {
      if (e.target.id !== "userSearch") return;
      App().state.ui.users.search = e.target.value;
      e.target.closest(".search-field")?.classList.toggle("has-value", Boolean(e.target.value));
      refreshTable(root);
    });

    root.addEventListener("change", (e) => {
      if (e.target.id !== "userStatusFilter") return;
      App().state.ui.users.status = e.target.value;
      refreshTable(root);
    });
  }

  window.Pages = window.Pages || {};
  window.Pages.users = { render, mount, openUserModal };
})(window);
