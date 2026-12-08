/* ============================================================
   SIFORA — Halaman 4: Materi Kaya Konten Guru
   ============================================================ */
(function (window) {
  "use strict";
  const U = window.SFUtils;
  const { esc } = U;
  const App = () => window.App;

  function getMaterials(classId) {
    return App().state.materials[classId] || window.SF_DATA.materialsByClass[classId] || [];
  }

  function render() {
    const clsId = App().state.materials.classId;
    const materials = clsId !== "all" ? getMaterials(clsId) : [];
    const classOptions = window.SF_DATA.classes
      .map((c) => `<option value="${c.id}" ${clsId === c.id ? "selected" : ""}>${esc(c.name)}</option>`)
      .join("");

    const statusOptions = [
      { value: "all", text: "Semua status" },
      { value: "published", text: "Published" },
      { value: "draft", text: "Draft" },
    ]
      .map((o) => `<option value="${o.value}" ${App().state.materials.status === o.value ? "selected" : ""}>${o.text}</option>`)
      .join("");

    // Build materials cards
    const cards = materials.map((m, i) => {
      const videoPreview = m.video_youtube
        ? `<div style="margin: 10px 0; min-height: 180px; background: #f1f5f9; border-radius: 8px; overflow: hidden;">
            <iframe width="100%" height="180" style="border: none;" src="${m.video_youtube.replace("watch?v=", "embed/")}?autoplay=0" frameborder="0" allowfullscreen></iframe>
          </div>`
        : "";

      const statusTag = m.status === "published" ? '<span class="badge badge-green soft">Published</span>' : '<span class="badge badge-orange soft">Draft</span>';

      return `
      <div class="panel panel-pad" style="margin-bottom: 12px; border: none;">
        <div class="panel-head" style="padding: 12px 0; border: none;">
          <div class="panel-title-row" style="align-items: flex-start; gap: 10px;">
            <span class="title-ico tone-${m.status === "published" ? "green" : "orange"}-soft">
              <span data-icon="${m.status === "published" ? "checkCircle" : "clock"}"></span>
            </span>
            <div>
              <h4 style="font-size: 13px; font-weight: 700; margin: 0;">${esc(m.judul)}</h4>
              <p style="font-size: 11px; color: var(--muted); margin: 4px 0 0;">${esc(m.deskripsi).substring(0, 80)}${esc(m.deskripsi).length > 80 ? "..." : ""}</p>
            </div>
          </div>
        </div>
        <div style="padding: 0 12px 12px;">
          ${videoPreview}
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 8px; font-size: 11px;">
            <div>
              <strong>Urutan:</strong> ${m.urutan}
            </div>
            <div>
              ${statusTag}
            </div>
          </div>
          ${m.gambar ? `<div style="margin: 8px 0;"><img src="${m.gambar}" style="width: 100%; height: 120px; object-fit: cover; border-radius: 6px; background: #e2e8f0;" alt="${esc(m.judul)}"></div>` : ""}
        </div>
        <div style="padding: 0 12px; display: flex; justify-content: space-between; align-items: center; font-size: 10px;">
          <span>${I("edit", 12)} Edit</span>
          <span>${I("eye", 12)} Preview</span>
        </div>
      </div>`;
    }).join("");

    const empty = `<div class="empty-state" style="padding: 40px 20px;">
      <span class="empty-icon">${I("book", 32)}</span>
      <h4>Belum ada materi</h4>
      <p>Klik tombol <strong>Buat Materi Baru</strong> untuk menambah materi pembelajaran.</p>
    </div>`;

    return `
      <section class="page-head">
        <div>
          <span class="head-kicker"><span data-icon="image"></span> Materi Kaya Konten</span>
          <h2>Kelola Materi Pembelajaran</h2>
          <p>Buat dan kelola materi dengan judul, deskripsi, gambar, dan video YouTube.</p>
        </div>
        <div class="page-head-actions">
          <div class="quick-filters">
            <label class="select-field">
              <span data-icon="filter"></span>
              <select id="materialClassFilter" aria-label="Pilih kelas">
                <option value="all">Semua Kelas</option>
                ${classOptions}
              </select>
            </label>
            <label class="select-field">
              <span data-icon="filter"></span>
              <select id="materialStatusFilter" aria-label="Filter status">
                ${statusOptions}
              </select>
            </label>
          </div>
          <button class="btn btn-primary" data-action="addMaterial">Buat Materi Baru</button>
        </div>
      </section>

      <div class="panel panel-pad">
        <div style="margin-bottom: 16px;">
          ${materials.length ? `<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 16px;">${cards.join("")}</div>` : empty}
        </div>
      </div>`;
  }

  function mount(root) {
    // Event: change kelas filter
    root.addEventListener("change", (e) => {
      if (e.target.id === "materialClassFilter") {
        App().state.materials.classId = e.target.value;
        App().renderPage();
      }
      if (e.target.id === "materialStatusFilter") {
        App().state.materials.status = e.target.value;
        App().renderPage();
      }
    });

    // Event: clear search (tidak ada search field di sini tapi tetap dipasang)
    root.addEventListener("click", (e) => {
      if (e.target.dataset.action === "clearMaterialSearch") {
        App().renderPage();
      }
    });
  }

  window.Pages = window.Pages || {};
  window.Pages.materials = { render, mount };
})(window);