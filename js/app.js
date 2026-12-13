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
    quiz: { title: "Quiz", crumb: "Quiz", icon: "calculator" },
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
      // Quiz state
      currentQuizAttempt: null,
      quizAnswers: {},
    };
  }

  const App = {
    state: null,
    PAGE_META,

    init() {
      this.state = this.loadState();
      this.bindShell();
      this.populateFilters();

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
          // Quiz state
          currentQuizAttempt: saved.currentQuizAttempt || null,
          quizAnswers: { ...saved.quizAnswers || {} },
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
            // Quiz state
            currentQuizAttempt: this.state.currentQuizAttempt,
            quizAnswers: this.state.quizAnswers,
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

      // Handle quiz answer submission
      document.addEventListener("submit", (e) => {
        const quizForm = e.target.closest(".quiz-form");
        if (quizForm) {
          e.preventDefault();
          this.handleQuizSubmit(quizForm);
        }
      });

      // Handle quiz answer selection
      document.addEventListener("change", (e) => {
        const radio = e.target.closest('input[type="radio"]');
        if (radio) {
          const questionId = radio.dataset.questionId;
          this.state.quizAnswers[questionId] = radio.value;
          this.save();
        }
      });

      // Mobile bottom navigation toggle
      this.toggleBottomNav();
      window.addEventListener("resize", () => this.toggleBottomNav());
    },

    afterGlobalFilter(message) {
      this.save();
      this.renderPage();
      UI.toast(message, { title: "Filter diperbarui", type: "info" });
    },

    toggleSidebar() {
      const sidebar = $("#sidebar");
      if (!sidebar) return;
      const isOpen = sidebar.hasAttribute("open");
      if (isOpen) {
        sidebar.setAttribute("closed", "");
      } else {
        sidebar.setAttribute("open", "");
      }
    },

    // --- Quiz handling ---
    startQuiz(quizId) {
      // Navigate to quiz page
      this.navigate("quiz");
      
      // Start quiz attempt via Convex
      // This would call the Convex function, but for now we'll set up local state
      const attempt = {
        id: Date.now(),
        quizId,
        startedAt: Date.now(),
        completedAt: null,
        score: null,
        totalQuestions: 10,
        status: "IN_PROGRESS",
        answers: {},
      };
      
      this.state.currentQuizAttempt = attempt;
      this.save();
      this.renderPage();
    },

    handleQuizSubmit(form) {
      // Get all selected answers
      const formData = new FormData(form);
      const answers = {};
      
      formData.forEach((value, key) => {
        if (key.startsWith("q_")) {
          answers[key] = value;
        }
      });
      
      this.state.quizAnswers = answers;
      this.save();
      
      // In a real implementation, this would call Convex submitQuiz
      // For now, just navigate to results
      UI.toast("Jawaban disimpan. Menghitung skor...", { title: "Quiz", type: "info" });
      
      // Simulate score calculation
      setTimeout(() => {
        const score = Math.round(Object.values(answers).filter(a => a).length / Object.keys(answers).length * 100);
        UI.toast(`Skor: ${score}%`, { title: "Quiz Selesai", type: "success" });
        this.navigate("dashboard");
      }, 1500);
    },

    toggleBottomNav() {
      const bottomNav = $("#bottom-nav");
      if (!bottomNav) return;
      
      if (window.innerWidth <= 768) {
        // Show bottom navigation on mobile
        bottomNav.style.display = "flex";
        bottomNav.style.justifyContent = "space-around";
        bottomNav.style.background = "var(--surface)";
        bottomNav.style.borderTop = "1px solid var(--border)";
        bottomNav.style.padding = "8px 0";
      } else {
        // Hide on desktop
        bottomNav.style.display = "none";
      }
    },
  };

  window.App = App;
  document.addEventListener("DOMContentLoaded", () => App.init());
})(window);