/* ============================================================
   SIFORA — App shell, state, routing, global interactions
   ============================================================ */
(function (window) {
  "use strict";

  const U = window.SFUtils;
  const { $, $$ } = U;
  const STORAGE_KEY = "sifora-guru-v1";

  const PAGE_META = {
    dashboard: { title: "Ringkasan Kelas", crumb: "Ringkasan", icon: "grid" },
    quick-grades: { title: "Input Nilai Cepat", crumb: "Nilai", icon: "calculator" },
    students: { title: "Daftar Siswa", crumb: "Siswa", icon: "users" },
    materials: { title: "Materi", crumb: "Materi", icon: "book" },
    tasks: { title: "Tugas & Pengumpulan", crumb: "Tugas", icon: "activity" },
  };

  function buildFreshState() {
    const data = window.SF_DATA;
    return {
      page: "dashboard",
      filters: {
        classId: "all",
      },
      // State per halaman
      quickGrades: {
        classId: "all",
        subject: "all",
        search: "",
      },
      students: {
        classId: "all",
        role: "all",
        search: "",
        status: "all",
      },
      materials: {
        classId: "all",
        status: "all",
      },
      tasks: {
        classId: "all",
        status: "all",
        search: "",
      },
      ui: {
        showAddClassModal: false,
      },
    };
  }

  const App = {
    state: null,
    PAGE_META,

    init() {
      this.state = this.loadState();
      this.bindShell();
      this.populateFilters();
      Icons.hydrate(document);
      this.updateNavCounts();

      const initial = (location.hash || "").replace("#", "");
      this.navigate(PAGE_META[initial] ? initial : "dashboard", { replaceHash: true });
    },

    loadState() {
      const fresh = buildFreshState();
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return fresh;
        const saved = JSON.parse(raw);
        if (!saved || saved.version !== window.SF_DATA.version) return fresh;
        return {
          ...fresh,
          quickGrades: { ...fresh.quickGrades, ...(saved.quickGrades || {}) },
          students: { ...fresh.students, ...(saved.students || {}) },
          materials: { ...fresh.materials, ...(saved.materials || {}) },
          tasks: { ...fresh.tasks, ...(saved.tasks || {}) },
          ui: { ...fresh.ui, ...(saved.ui || {}) },
        };
      } catch (err) {
        console.warn("SIFORA: gagal memuat state tersimpan", err);
        return fresh;
      }
    },

    save() {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            version: window.SF_DATA.version,
            quickGrades: this.state.quickGrades,
            students: this.state.students,
            materials: this.state.materials,
            tasks: this.state.tasks,
            ui: this.state.ui,
          })
        );
      } catch (err) {
        console.warn("SIFORA: penyimpanan lokal tidak tersedia", err);
      }
    },

    resetDemo() {
      localStorage.removeItem(STORAGE_KEY);
      const page = this.state.page;
      const ui = this.state.ui;
      this.state = buildFreshState();
      this.state.page = page;
      this.state.ui = ui;
      this.save();
      this.updateNavCounts();
      this.renderPage();
      UI.toast("Data dikembalikan ke kondisi awal.", { title: "Reset selesai", type: "info" });
    },

    navigate(page, opts = {}) {
      if (!PAGE_META[page]) page = "dashboard";
      this.state.page = page;
      if (!opts.replaceHash) {
        try { history.replaceState(null, "", `#${page}`); } catch (_) {}
      } else {
        try { history.replaceState(null, "", `#${page}`); } catch (_) {}
      }
      $$(".nav-item").forEach((item) => item.classList.toggle("is-active", item.dataset.page === page));
      const meta = PAGE_META[page];
      const titleEl = $("#pageTitle");
      const crumbEl = $("#crumbCurrent");
      if (titleEl) titleEl.textContent = meta.title;
      if (crumbEl) crumbEl.textContent = meta.crumb;
      this.closeSidebar();
      this.renderPage();
      const content = $("#pageContent");
      if (content) content.scrollTop = 0;
      window.scrollTo({ top: 0, behavior: "smooth" });
    },

    renderPage() {
      const page = window.Pages?.[this.state.page];
      const content = $("#pageContent");
      if (!content) return;
      if (!page) {
        content.innerHTML = UI.emptyState("info", "Halaman tidak ditemukan", "Silakan pilih menu lain pada sidebar.");
        return;
      }
      content.innerHTML = `<div class="page-view">${page.render()}</div>`;
      content.classList.remove("page-enter");
      void content.offsetWidth;
      content.classList.add("page-enter");
      if (page.mount) page.mount(content);
      Icons.hydrate(content || document);
    },

    /* ---------------- Shell bindings ---------------- */
    bindShell() {
      $("#menuBtn")?.addEventListener("click", () => this.toggleSidebar());
      $("#sidebarOverlay")?.addEventListener("click", () => this.closeSidebar());

      $$(".nav-item").forEach((item) =>
        item.addEventListener("click", () => this.navigate(item.dataset.page))
      );

      $("#filterClass")?.addEventListener("change", (e) => {
        this.state.filters.classId = e.target.value;
        this.afterGlobalFilter(`Kelas: ${e.target.options[e.target.selectedIndex].textContent}.`);
      });

      $("#quickClassFilter")?.addEventListener("change", (e) => {
        this.state.quickGrades.classId = e.target.value;
        this.renderPage();
      });

      $("#quickGradeSubject")?.addEventListener("change", (e) => {
        this.state.quickGrades.subject = e.target.value;
        this.renderPage();
      });

      $("#quickSearch")?.addEventListener("input", (e) => {
        this.state.quickGrades.search = e.target.value;
        this.renderPage();
      });

      $("#studentSearch")?.addEventListener("input", (e) => {
        this.state.students.search = e.target.value;
        this.renderPage();
      });

      $("#studentStatusFilter")?.addEventListener("change", (e) => {
        this.state.students.status = e.target.value;
        this.renderPage();
      });

      $("#materialClassFilter")?.addEventListener("change", (e) => {
        this.state.materials.classId = e.target.value;
        this.renderPage();
      });

      $("#taskClassFilter")?.addEventListener("change", (e) => {
        this.state.tasks.classId = e.target.value;
        this.renderPage();
      });

      $("#taskSearch")?.addEventListener("input", (e) => {
        this.state.tasks.search = e.target.value;
        this.renderPage();
      });

      $("#taskStatusFilter")?.addEventListener("change", (e) => {
        this.state.tasks.status = e.target.value;
        this.renderPage();
      });

      $("#notifBtn")?.addEventListener("click", () => this.openNotifications());
      $("#sidebarProfile")?.addEventListener("click", () => this.openAccountInfo());

      const profileBtn = $("#profileBtn");
      const profileMenu = $("#profileMenu");
      profileBtn?.addEventListener("click", (e) => {
        e.stopPropagation();
        const isHidden = profileMenu.hasAttribute("hidden");
        if (isHidden) profileMenu.removeAttribute("hidden");
        else profileMenu.setAttribute("hidden", "");
        profileBtn.setAttribute("aria-expanded", String(isHidden));
      });
      document.addEventListener("click", (e) => {
        if (!profileMenu || profileMenu.hasAttribute("hidden")) return;
        if (!e.target.closest("#profileMenu") && !e.target.closest("#profileBtn")) {
          profileMenu.setAttribute("hidden", "");
          profileBtn.setAttribute("aria-expanded", "false");
        }
      });
      profileMenu?.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-action]");
        if (!btn) return;
        profileMenu.setAttribute("hidden", "");
        profileBtn.setAttribute("aria-expanded", "false");
        const action = btn.dataset.action;
        if (action === "reset-demo") {
          this.resetDemo();
        } else if (action === "logout") {
          UI.confirm({
            title: "Keluar dari sesi?",
            message: "Anda akan keluar dari Dashboard Guru. Pada implementasi produksi, sesi akan diakhiri di server.",
            confirmText: "Keluar",
            tone: "danger",
            icon: "logout",
            onConfirm: () => UI.toast("Sesi demo tetap aktif. Hubungkan autentikasi saat integrasi backend.", { title: "Logout disimulasikan", type: "info" }),
          });
        } else if (action === "profile-security") {
          this.openAccountInfo();
        }
      });

      window.addEventListener("hashchange", () => {
        const page = (location.hash || "").replace("#", "");
        if (PAGE_META[page] && page !== this.state.page) this.navigate(page, { replaceHash: true });
      });

      document.addEventListener("keydown", (e) => {
        if (e.key === "/" && !/input|textarea|select/i.test(document.activeElement.tagName)) {
          const search = $(".search-field input");
          if (search) {
            e.preventDefault();
            search.focus();
          }
        }
      });
    },

    afterGlobalFilter(message) {
      this.save();
      this.renderPage();
      UI.toast(message, { title: "Filter diperbarui", type: "info" });
    },

    toggleSidebar() {
      const sidebar = $("#sidebar");
      const overlay = $("#sidebarOverlay");
      if (!sidebar) return;
      const open = sidebar.classList.toggle("is-open");
      if (overlay) overlay.hidden = !open;
      $("#menuBtn")?.setAttribute("aria-expanded", String(open));
      document.body.classList.toggle("has-overlay", open);
    },

    closeSidebar() {
      const sidebar = $("#sidebar");
      if (!sidebar || !sidebar.classList.contains("is-open")) return;
      sidebar.classList.remove("is-open");
      const overlay = $("#sidebarOverlay");
      if (overlay) overlay.hidden = true;
      $("#menuBtn")?.setAttribute("aria-expanded", "false");
      document.body.classList.remove("has-overlay");
    },

    populateFilters() {
      const classSelect = $("#quickClassFilter");
      if (!classSelect) return;
      classSelect.innerHTML =
        `<option value="all">Semua Kelas</option>` +
        window.SF_DATA.classes.map((c) => `<option value="${c.id}">${esc(c.name)} — ${c.mapel} (${c.pelajar} pel)</option>`).join("");

      const quickGradeClass = $("#quickGradeClass");
      if (quickGradeClass) {
        quickGradeClass.innerHTML =
          `<option value="all">Semua Kelas</option>` +
          window.SF_DATA.classes.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("");
      }

      const quickGradeSubject = $("#quickGradeSubject");
      if (quickGradeSubject) {
        quickGradeSubject.innerHTML =
          `<option value="all">Semua Mapel</option>` +
          window.SF_DATA.subjects.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("");
      }
    },

    updateNavCounts() {
      const navUser = $("#navUserCount");
      if (navUser) navUser.textContent = window.SF_DATA.classes.reduce((sum, c) => sum + c.pelajar, 0);
    },

    openNotifications() {
      const items = window.SF_DATA.notifications
        .map((n) => `
        <div class="followup-item">
          <span class="followup-icon tone-${n.tone}-soft">${I(n.icon, 16)}</span>
          <div class="followup-copy">
            <strong>${esc(n.title)}</strong>
            <p>${esc(n.text)}</p>
            <div class="followup-meta">${I("clock", 11)} ${esc(n.time)}</div>
          </div>
        </div>`).join("");
      UI.modal.open({
        title: "Notifikasi",
        subtitle: "Ringkasan hal yang perlu perhatian hari ini",
        icon: "bell",
        tone: "blue",
        size: "sm",
        body: `<div class="followup-list">${items}</div>
          <div class="help-banner section-gap">${I("info", 17)}<span>Notifikasi bersifat sementara pada demo. Integrasikan dengan tabel notifications saat produksi.</span></div>`,
        footer: `<button class="btn btn-ghost" data-close>Tutup</button>`,
      });
    },

    openAccountInfo() {
      UI.modal.open({
        title: "Profil Guru",
        subtitle: "Akun dengan akses ke kelas dan mata pelajaran",
        icon: "shield",
        tone: "navy",
        size: "sm",
        body: `
          <div class="detail-spotlight">
            ${I("avatar", "lg")}
            <div class="spot-copy">
              <strong>Ahmad Rizaldi</strong>
              <span>Guru Informatika · admin@sifora.sch.id</span>
              <div class="detail-chips"><span class="badge badge-navy">SUPER ADMIN</span><span class="badge badge-green soft">Aktif</span></div>
            </div>
          </div>
          <div class="form-grid">
            <div class="form-field"><label>NIP</label><div class="chip">19850520 201001 1 003</div></div>
            <div class="form-field"><label>Mata Pelajaran</label><div class="chip">Informatika</div></div>
            <div class="form-field"><label>Kelas</label><div class="chip">X RPL 1, X RPL 2, XI RPL 1</div></div>
          </div>
          <div class="form-note section-gap">${I("shield", 16)}<span>Perangkat dan lokasi tercatat untuk keamanan akun.</span></div>`,
        footer: `<button class="btn btn-ghost" data-close>Tutup</button>`,
      });
    },

    /* ---------------- Derived selectors ---------------- */
    getClass(id) {
      return window.SF_DATA.classes.find((c) => c.id === id);
    },
    getStudents(classId) {
      return window.SF_DATA.studentsByClass[classId] || [];
    },
    getSubject(id) {
      return window.SF_DATA.subjects.find((s) => s.id === id);
    },
    getTeacher(id) {
      return this.state.users?.find((u) => u.id === id);
    },
    className(id) {
      return this.getClass(id)?.name || "—";
    },
    subjectName(id) {
      return this.getSubject(id)?.name || "—";
    },
    classStudents(classId) {
      return this.getStudents(classId) || [];
    },

    /* ---------------- Logging ---------------- */
    addLog({ action, summary, target = "" }) {
      // Simpan ke localStorage logs
      const logsKey = "sifora-guru-logs";
      let logs = [];
      try {
        const raw = localStorage.getItem(logsKey);
        if (raw) logs = JSON.parse(raw);
      } catch (_) {}
      logs.unshift({ id: U.uid("log"), at: new Date().toISOString(), action, summary, target });
      try { localStorage.setItem(logsKey, JSON.stringify(logs)); } catch (_) {}
    },

    refreshMeta() {
      this.updateNavCounts();
      this.save();
    },
  };

  window.App = App;
  document.addEventListener("DOMContentLoaded", () => App.init());
})(window);