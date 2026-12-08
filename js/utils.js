/* ============================================================
   SIFORA — Shared utilities
   ============================================================ */
(function (window) {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const esc = (value) =>
    String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");

  const pad = (n) => String(n).padStart(2, "0");

  const fmtNum = (n) => new Intl.NumberFormat("id-ID").format(n ?? 0);

  const fmtDate = (value, opts = {}) => {
    const d = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(d.getTime())) return "—";
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      ...opts,
    }).format(d);
  };

  const fmtDateTime = (value) => {
    const d = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(d.getTime())) return "—";
    return `${fmtDate(d)} · ${pad(d.getHours())}.${pad(d.getMinutes())}`;
  };

  const fmtTime = (value) => {
    const d = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(d.getTime())) return "—";
    return `${pad(d.getHours())}.${pad(d.getMinutes())}`;
  };

  const fmtRelative = (value) => {
    const d = new Date(value);
    const diff = Date.now() - d.getTime();
    const mins = Math.round(diff / 60000);
    if (mins < 1) return "baru saja";
    if (mins < 60) return `${mins} menit lalu`;
    const hours = Math.round(mins / 60);
    if (hours < 24) return `${hours} jam lalu`;
    const days = Math.round(hours / 24);
    if (days < 30) return `${days} hari lalu`;
    return fmtDate(d);
  };

  const toLocalInput = (value) => {
    const d = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const initials = (name = "") =>
    name
      .replace(/^(Muhammad|Mohammad|M\.)\s+/i, "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase();

  const hashString = (str = "") => {
    let h = 0;
    for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
    return h;
  };

  const hueOf = (name = "") => (hashString(name) * 47) % 360;

  const uid = (prefix = "id") =>
    `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

  const avg = (arr) => {
    const nums = arr.filter((n) => typeof n === "number" && !Number.isNaN(n));
    return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
  };

  const debounce = (fn, wait = 220) => {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), wait);
    };
  };

  const downloadFile = (filename, content, mime = "text/plain;charset=utf-8") => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const toCsv = (rows) => {
    const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    return "\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
  };

  const downloadCsv = (filename, rows) =>
    downloadFile(filename, toCsv(rows), "text/csv;charset=utf-8");

  const parseCsv = (text) => {
    const rows = [];
    let row = [];
    let cell = "";
    let quoted = false;
    const src = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (quoted) {
        if (ch === '"' && src[i + 1] === '"') {
          cell += '"';
          i++;
        } else if (ch === '"') quoted = false;
        else cell += ch;
      } else if (ch === '"') quoted = true;
      else if (ch === "," || ch === ";") {
        row.push(cell.trim());
        cell = "";
      } else if (ch === "\n") {
        row.push(cell.trim());
        if (row.some((c) => c !== "")) rows.push(row);
        row = [];
        cell = "";
      } else cell += ch;
    }
    row.push(cell.trim());
    if (row.some((c) => c !== "")) rows.push(row);
    return rows;
  };

  const weightedFinal = (scores) => {
    const weights = { tugas: 0.3, kuis: 0.2, uts: 0.25, praktik: 0.25 };
    let total = 0;
    let used = 0;
    Object.keys(weights).forEach((key) => {
      const v = scores?.[key];
      if (typeof v === "number" && !Number.isNaN(v)) {
        total += v * weights[key];
        used += weights[key];
      }
    });
    return used ? Math.round((total / used) * 10) / 10 : null;
  };

  const pct = (part, total) => (total ? Math.round((part / total) * 100) : 0);

  const toneForPercent = (value, good = 75, warn = 55) =>
    value >= good ? "green" : value >= warn ? "orange" : "pink";

  const sortByDateDesc = (arr, key = "at") =>
    arr.slice().sort((a, b) => new Date(b[key]) - new Date(a[key]));

  window.SFUtils = {
    $, $$, esc, fmtNum, fmtDate, fmtDateTime, fmtTime, fmtRelative,
    toLocalInput, initials, hashString, hueOf, uid, clamp, avg, debounce,
    downloadFile, downloadCsv, toCsv, parseCsv, weightedFinal, pct,
    toneForPercent, sortByDateDesc,
  };
})(window);
