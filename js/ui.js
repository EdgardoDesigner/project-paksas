/* ============================================================
   SIFORA — Shared UI helpers (toast, modal, drawer, badges)
   ============================================================ */
(function (window) {
  "use strict";
  const { esc, hueOf, initials } = window.SFUtils;
  const I = (name, size = 18) => window.Icons.get(name, size);

  const overlayStack = [];

  /* ---------------- Toast ---------------- */
  function toast(message, opts = {}) {
    const { type = "success", title = "" } = opts;
    const root = document.getElementById("toast-root");
    if (!root) return;
    const icons = { success: "checkCircle", info: "info", warn: "alert", error: "xCircle" };
    const node = document.createElement("div");
    node.className = `toast toast-${type}`;
    node.innerHTML = `
      <span class="toast-icon">${I(icons[type] || "info", 20)}</span>
      <div class="toast-copy">
        ${title ? `<strong>${esc(title)}</strong>` : ""}
        <p>${esc(message)}</p>
      </div>
      <button class="toast-close" aria-label="Tutup notifikasi">${I("close", 16)}</button>
      <span class="toast-timer"></span>
    `;
    const remove = () => {
      node.classList.add("is-leaving");
      setTimeout(() => node.remove(), 260);
    };
    node.querySelector(".toast-close").addEventListener("click", remove);
    root.appendChild(node);
    requestAnimationFrame(() => node.classList.add("is-visible"));
    setTimeout(remove, 4600);
  }

  /* ---------------- Badges & avatars ---------------- */
  function avatar(user, size = "md") {
    const name = typeof user === "string" ? user : user?.name || "?";
    const hue = hueOf(name);
    return `<span class="avatar avatar-${size}" style="--av-h:${hue}" aria-hidden="true">${esc(initials(name))}</span>`;
  }

  function roleBadge(role) {
    const map = {
      guru: ["Guru", "violet"],
      murid: ["Murid", "blue"],
      admin: ["Super Admin", "navy"],
    };
    const [label, tone] = map[role] || [role, "slate"];
    return `<span class="badge badge-${tone}"><span class="badge-dot"></span>${label}</span>`;
  }

  function statusBadge(status) {
    const map = {
      active: ["Aktif", "green"],
      inactive: ["Nonaktif", "slate"],
      pending: ["Menunggu Aktivasi", "orange"],
      published: ["Published", "green"],
      draft: ["Draft", "slate"],
      closed: ["Ditutup", "navy"],
    };
    const [label, tone] = map[status] || [status, "slate"];
    return `<span class="badge badge-${tone} soft">${label}</span>`;
  }

  function progress(value, tone = "blue", opts = {}) {
    const { thin = false, label = false } = opts;
    const v = Math.max(0, Math.min(100, Math.round(value)));
    return `
      <div class="progress-wrap ${thin ? "is-thin" : ""}">
        <div class="progress" role="progressbar" aria-valuenow="${v}" aria-valuemin="0" aria-valuemax="100">
          <span class="progress-fill tone-${tone}" style="width:${v}%"></span>
        </div>
        ${label ? `<span class="progress-label">${v}%</span>` : ""}
      </div>`;
  }

  /* ---------------- Modal ---------------- */
  function createOverlay(kind, opts) {
    const {
      title = "", subtitle = "", body = "", footer = "", size = "md",
      icon = "sparkle", tone = "blue", onMount, dismissible = true, eyebrow = "",
    } = opts;

    if (kind === "modal" && overlayStack.length) closeTop();

    const root = document.createElement("div");
    root.className = `overlay ${kind === "drawer" ? "drawer-overlay" : "modal-overlay"}`;
    root.innerHTML = `
      <div class="${kind === "drawer" ? "drawer-panel" : `modal-panel modal-${size}`}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <header class="overlay-head">
          <div class="overlay-title">
            <span class="overlay-icon tone-${tone}-soft">${I(icon, 20)}</span>
            <div>
              ${eyebrow ? `<span class="overlay-eyebrow">${esc(eyebrow)}</span>` : ""}
              <h2>${esc(title)}</h2>
              ${subtitle ? `<p>${esc(subtitle)}</p>` : ""}
            </div>
          </div>
          <button class="icon-btn overlay-close" aria-label="Tutup">${I("close", 18)}</button>
        </header>
        <div class="overlay-body"></div>
        ${footer ? `<footer class="overlay-foot">${footer}</footer>` : ""}
      </div>`;

    const bodyEl = root.querySelector(".overlay-body");
    if (typeof body === "string") bodyEl.innerHTML = body;
    else if (body instanceof Node) bodyEl.appendChild(body);

    document.getElementById("modal-root").appendChild(root);
    requestAnimationFrame(() => root.classList.add("is-open"));

    const close = () => {
      if (root.dataset.closing === "1") return;
      root.dataset.closing = "1";
      root.classList.remove("is-open");
      const idx = overlayStack.indexOf(handle);
      if (idx > -1) overlayStack.splice(idx, 1);
      document.body.classList.toggle("has-overlay", overlayStack.length > 0);
      setTimeout(() => root.remove(), 260);
    };

    const handle = { root, body: bodyEl, close, panel: root.querySelector(kind === "drawer" ? ".drawer-panel" : ".modal-panel") };
    overlayStack.push(handle);
    document.body.classList.add("has-overlay");

    root.querySelector(".overlay-close").addEventListener("click", close);
    if (dismissible) {
      root.addEventListener("mousedown", (e) => {
        if (e.target === root) close();
      });
    }
    root.addEventListener("click", (e) => {
      if (e.target.closest("[data-close]")) close();
    });

    if (onMount) onMount(handle);
    setTimeout(() => {
      const focusable = root.querySelector("input, select, textarea, button:not(.overlay-close):not([data-close])");
      if (focusable) focusable.focus({ preventScroll: true });
    }, 120);
    return handle;
  }

  function closeTop() {
    const top = overlayStack[overlayStack.length - 1];
    if (top) top.close();
  }

  const modal = {
    open: (opts) => createOverlay("modal", opts),
    close: closeTop,
  };
  const drawer = {
    open: (opts) => createOverlay("drawer", opts),
    close: closeTop,
  };

  function confirm(opts) {
    const {
      title = "Konfirmasi tindakan", message = "Apakah Anda yakin ingin melanjutkan?",
      confirmText = "Ya, lanjutkan", cancelText = "Batal",
      tone = "danger", icon = "alert", onConfirm,
    } = opts;
    const body = `
      <div class="confirm-copy">
        <p>${message}</p>
        <div class="confirm-note">${I("info", 16)} <span>Tindakan ini akan dicatat pada log aktivitas.</span></div>
      </div>`;
    const m = modal.open({
      title,
      body,
      icon,
      tone,
      size: "sm",
      footer: `
        <button class="btn btn-ghost" data-close>${cancelText}</button>
        <button class="btn btn-${tone === "danger" ? "danger" : "primary"}" id="confirmAction">${confirmText}</button>`,
      onMount: (h) => {
        h.root.querySelector("#confirmAction").addEventListener("click", () => {
          h.close();
          onConfirm && onConfirm();
        });
      },
    });
    return m;
  }

  function emptyState(icon, title, text) {
    return `<div class="empty-state">
      <span class="empty-icon">${I(icon, 26)}</span>
      <h4>${esc(title)}</h4>
      <p>${esc(text)}</p>
    </div>`;
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && overlayStack.length) {
      e.preventDefault();
      closeTop();
    }
  });

  window.UI = {
    toast, avatar, roleBadge, statusBadge, progress,
    modal, drawer, confirm, emptyState, closeTop, icon: I,
  };
})(window);