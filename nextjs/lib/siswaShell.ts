// Markup + CSS for the Siswa learning room, faithfully ported from the reference design.
// The interactive behaviour lives in /public/siswa-app.js and is attached on mount.

export const siswaShellHtml = String.raw`<style>
   :root {
     --navy-950: #0b1d3a;
     --navy-900: #112a52;
     --navy-800: #173768;
     --navy-700: #1e447d;
     --blue-600: #2563eb;
     --blue-500: #3b82f6;
     --blue-50: #eff6ff;
     --blue-100: #dbeafe;
     --purple-600: #7c3aed;
     --purple-50: #f5f3ff;
     --teal-600: #0d9488;
     --teal-50: #f0fdfa;
     --green-600: #16a34a;
     --green-50: #f0fdf4;
     --orange-600: #ea580c;
     --orange-50: #fff7ed;
     --pink-600: #db2777;
     --bg-page: #f5f8fc;
     --surface: #ffffff;
     --text-main: #0f172a;
     --text-muted: #64748b;
     --border: #e2e8f0;
     --radius-xl: 22px;
     --radius-lg: 18px;
     --radius-md: 14px;
     --radius-sm: 10px;
     --shadow-card: 0 10px 28px -8px rgba(15, 23, 42, 0.07), 0 2px 6px rgba(15, 23, 42, 0.03);
     --shadow-hover: 0 18px 36px -10px rgba(17, 42, 82, 0.13), 0 6px 14px rgba(15, 23, 42, 0.05);
     --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
     --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
   }

   * { box-sizing: border-box; margin: 0; padding: 0; }
   html { scroll-behavior: smooth; }
   body {
     font-family: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif;
     background:
       radial-gradient(circle at 12% 6%, rgba(37, 99, 235, 0.06), transparent 36%),
       radial-gradient(circle at 90% 14%, rgba(124, 58, 237, 0.05), transparent 34%),
       var(--bg-page);
     color: var(--text-main);
     line-height: 1.6;
     min-height: 100vh;
     padding-bottom: 56px;
   }

   .ms {
     font-family: "Material Symbols Rounded";
     font-weight: normal; font-style: normal; font-size: 20px; line-height: 1;
     letter-spacing: normal; text-transform: none; display: inline-flex;
     align-items: center; justify-content: center; white-space: nowrap;
     direction: ltr; user-select: none;
     font-variation-settings: "FILL" 0, "wght" 500, "GRAD" 0, "opsz" 24;
   }
   .ms-fill { font-variation-settings: "FILL" 1, "wght" 500, "GRAD" 0, "opsz" 24; }
   .ms-sm { font-size: 16px; }
   .ms-lg { font-size: 24px; }

   .container { max-width: 1120px; margin: 0 auto; padding: 0 18px; }

   .topbar {
     position: sticky; top: 0; z-index: 40;
     background: rgba(255, 255, 255, 0.92);
     backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
     border-bottom: 1px solid rgba(226, 232, 240, 0.85);
   }
   .topbar-inner {
     max-width: 1120px; margin: 0 auto; padding: 10px 18px;
     display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
   }
   .brand { display: flex; align-items: center; gap: 10px; text-decoration: none; color: var(--navy-900); }
   .brand-badge {
     width: 38px; height: 38px; border-radius: 12px;
     background: linear-gradient(145deg, var(--navy-900), var(--blue-600));
     color: #fff; display: grid; place-items: center;
     box-shadow: 0 8px 18px rgba(37, 99, 235, 0.24);
     transition: transform 0.25s var(--ease-spring);
   }
   .brand:hover .brand-badge { transform: scale(1.05); }
   .brand-title { font-weight: 800; font-size: 15.5px; line-height: 1.15; display: flex; align-items: center; gap: 6px; }
   .student-pill { background: var(--teal-50); color: var(--teal-600); border: 1px solid #99f6e4; font-size: 10px; font-weight: 800; padding: 2px 8px; border-radius: 999px; }
   .brand-sub { font-size: 11px; color: var(--text-muted); }
   .topbar-right { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
   .student-chip {
     display: inline-flex; align-items: center; gap: 6px; background: #f8fafc; border: 1px solid var(--border);
     padding: 6px 11px; border-radius: 999px; font-size: 12px; font-weight: 700; color: var(--navy-900);
   }

   select, input[type="text"], input[type="url"], input[type="date"], textarea {
     font-family: inherit; font-size: 13.5px; color: var(--text-main); background: #fff;
     border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 9px 12px; outline: none;
     transition: border-color 0.2s var(--ease-out), box-shadow 0.2s var(--ease-out);
   }
   select:focus, input:focus, textarea:focus { border-color: var(--blue-600); box-shadow: 0 0 0 3.5px rgba(37, 99, 235, 0.14); }
   textarea { resize: vertical; min-height: 78px; }

   .classroom-hero {
     position: relative; overflow: hidden;
     background:
       linear-gradient(to right, rgba(255, 255, 255, 0.055) 1px, transparent 1px),
       linear-gradient(to bottom, rgba(255, 255, 255, 0.055) 1px, transparent 1px),
       linear-gradient(125deg, var(--navy-950) 0%, var(--navy-800) 55%, #1d4ed8 100%);
     background-size: 40px 40px, 40px 40px, cover;
     color: #fff; padding: 26px 0;
   }
   .classroom-hero-grid { position: relative; z-index: 1; display: grid; grid-template-columns: 1.35fr 0.65fr; gap: 20px; align-items: center; }
   .hero-kicker {
     display: inline-flex; align-items: center; gap: 6px; background: rgba(255, 255, 255, 0.14);
     border: 1px solid rgba(255, 255, 255, 0.22); padding: 4px 12px; border-radius: 999px;
     font-size: 11.5px; font-weight: 600; margin-bottom: 8px;
   }
   .classroom-hero h1 { font-size: clamp(22px, 3.2vw, 31px); font-weight: 800; letter-spacing: -0.02em; line-height: 1.18; }
   .classroom-hero p { color: rgba(255, 255, 255, 0.85); font-size: 13.5px; margin-top: 6px; max-width: 560px; }
   .hero-progress-box { background: rgba(255, 255, 255, 0.11); backdrop-filter: blur(10px); border: 1px solid rgba(255, 255, 255, 0.2); border-radius: var(--radius-lg); padding: 16px; }

   .progress-track { position: relative; height: 10px; background: rgba(255, 255, 255, 0.18); border-radius: 999px; overflow: hidden; margin: 9px 0 6px; }
   .progress-track.light { background: #e2e8f0; }
   .progress-fill { position: relative; height: 100%; border-radius: 999px; background: linear-gradient(90deg, #60a5fa, #34d399); transition: width 0.5s var(--ease-out); overflow: hidden; }
   .progress-fill.vivid { background: linear-gradient(90deg, var(--blue-600), var(--purple-600), var(--pink-600)); }
   .progress-fill::after {
     content: ""; position: absolute; inset: 0;
     background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.35), transparent);
     transform: translateX(-100%); animation: shimmer 2.4s infinite;
   }
   @keyframes shimmer { 100% { transform: translateX(100%); } }

   .desktop-nav {
     margin: 20px 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;
     background: var(--surface); padding: 7px; border-radius: 16px; border: 1px solid var(--border); box-shadow: var(--shadow-card);
   }
   .desk-tab {
     border: none; background: transparent; color: var(--text-muted); font-family: inherit; font-size: 13.5px;
     font-weight: 700; padding: 11px 14px; border-radius: 11px; cursor: pointer;
     display: inline-flex; align-items: center; justify-content: center; gap: 8px; transition: all 0.22s var(--ease-out);
   }
   .desk-tab:hover { background: #f8fafc; color: var(--text-main); }
   .desk-tab.active { background: linear-gradient(135deg, var(--blue-600), #1d4ed8); color: #fff; box-shadow: 0 8px 18px rgba(37, 99, 235, 0.24); }
   .desk-tab.active .ms { font-variation-settings: "FILL" 1, "wght" 600, "GRAD" 0, "opsz" 24; }
   .count-badge { font-size: 11px; padding: 2px 7px; border-radius: 999px; background: rgba(15, 23, 42, 0.08); color: inherit; }
   .desk-tab.active .count-badge { background: rgba(255, 255, 255, 0.24); color: #fff; }

   .bottom-nav { display: none; }
   @keyframes tabEnter { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
   .tab-enter { animation: tabEnter 0.3s var(--ease-out) both; }

   .summary-strip { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 18px; }
   .summary-card {
     background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 16px;
     box-shadow: var(--shadow-card); display: flex; align-items: center; gap: 13px;
     transition: transform 0.22s var(--ease-out), box-shadow 0.22s var(--ease-out);
   }
   .summary-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-hover); }
   .summary-icon { width: 44px; height: 44px; border-radius: 12px; display: grid; place-items: center; flex-shrink: 0; }
   .summary-num { font-size: 22px; font-weight: 800; color: var(--navy-900); line-height: 1.1; }
   .summary-lbl { font-size: 12px; color: var(--text-muted); font-weight: 600; margin-top: 2px; }

   .card-surface { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 20px; box-shadow: var(--shadow-card); margin-bottom: 18px; }
   .section-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 14px; }
   .section-title { font-size: 17px; font-weight: 800; color: var(--navy-900); }
   .section-sub { font-size: 12.5px; color: var(--text-muted); }

   .stream-list { display: grid; gap: 16px; }
   .stream-card {
     background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 18px;
     box-shadow: var(--shadow-card);
     transition: transform 0.22s var(--ease-out), box-shadow 0.22s var(--ease-out), border-color 0.22s;
   }
   .stream-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-hover); border-color: #cbd5e1; }
   .stream-card.done { border-left: 5px solid var(--green-600); }
   .stream-card.pending-materi { border-left: 5px solid var(--blue-600); }
   .stream-card.tugas-open { border-top: 4px solid var(--purple-600); }
   .stream-card.tugas-done { border-top: 4px solid var(--green-600); }
   .stream-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
   .stream-title { font-size: 17px; font-weight: 800; color: var(--navy-900); margin-top: 6px; }
   .stream-desc { margin-top: 8px; font-size: 13.5px; color: #334155; white-space: pre-line; }

   .media-grid { margin-top: 14px; display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 14px; }
   .media-card { border-radius: 12px; overflow: hidden; border: 1px solid var(--border); background: #f8fafc; }
   .media-card img { width: 100%; height: 215px; object-fit: cover; display: block; }
   .yt-wrap { position: relative; padding-bottom: 56.25%; height: 0; background: #0f172a; }
   .yt-wrap iframe { position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: 0; }

   .note-box { margin-top: 14px; background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 12px; }
   .note-box-label { display: flex; align-items: center; gap: 6x; font-size: 12px; font-weight: 700; color: var(--navy-800); margin-bottom: 8px; }

   .submit-panel { margin-top: 14px; padding-top: 14px; border-top: 1px dashed var(--border); display: grid; gap: 10px; }
   .submit-fields { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }

   .table-wrap { overflow-x: auto; border: 1px solid var(--border); border-radius: var(--radius-md); }
   table { width: 100%; border-collapse: collapse; font-size: 13.5px; background: #fff; }
   th { background: #f8fafc; color: var(--navy-900); font-weight: 700; text-align: left; padding: 12px 14px; border-bottom: 1px solid var(--border); white-space: nowrap; }
   td { padding: 12px 14px; border-bottom: 1px solid #f1f5f9; }
   tr:last-child td { border-bottom: none; }
   .score-pill { display: inline-flex; align-items: center; justify-content: center; min-width: 44px; padding: 4px 10px; border-radius: 999px; font-weight: 800; font-size: 12.5px; }
   .s-high { background: var(--green-50); color: var(--green-600); }
   .s-mid { background: var(--blue-50); color: var(--blue-600); }
   .s-none { background: #f1f5f9; color: var(--text-muted); }

   /* ===== Tampilan spreadsheet nilai ===== */
   .sheet-card {
     background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg);
     box-shadow: var(--shadow-card); overflow: hidden; margin-bottom: 18px;
   }
   .sheet-toolbar {
     display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
     padding: 14px 18px; border-bottom: 1px solid var(--border);
     background: linear-gradient(180deg, #fbfdff, #f4f8fd);
   }
   .sheet-toolbar-left { display: flex; align-items: center; gap: 10px; }
   .sheet-badge {
     display: inline-flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 800;
     letter-spacing: 0.5px; text-transform: uppercase; color: var(--blue-600);
     background: var(--blue-50); border: 1px solid var(--blue-100); padding: 4px 10px; border-radius: 999px;
   }
   .sheet-title { font-size: 16px; font-weight: 800; color: var(--navy-900); }
   .sheet-sub { font-size: 12px; color: var(--text-muted); }
   .sheet-scroll { overflow-x: auto; -webkit-overflow-scrolling: touch; background: #fff; }
   table.sheet {
     width: 100%; min-width: 620px; border-collapse: separate; border-spacing: 0;
     font-size: 13.5px; font-variant-numeric: tabular-nums;
   }
   table.sheet thead th {
     position: sticky; top: 0; z-index: 3; background: #eef4fb; color: var(--navy-800);
     font-weight: 800; font-size: 11.5px; letter-spacing: 0.4px; text-transform: uppercase;
     padding: 10px 12px; border-bottom: 1px solid #d7e3f0; border-right: 1px solid #e2ebf5;
     white-space: nowrap; text-align: center;
   }
   table.sheet thead th.text-left { text-align: left; }
   table.sheet tbody td {
     padding: 0; border-bottom: 1px solid #eef2f7; border-right: 1px solid #eef2f7;
     transition: background 0.14s; vertical-align: middle;
   }
   table.sheet tbody tr:nth-child(even) td { background: #fafcff; }
   table.sheet tbody tr:hover td { background: #eef6ff; }
   table.sheet tbody tr:last-child td { border-bottom: none; }
   table.sheet td.text-left { padding: 10px 12px; text-align: left; }
   table.sheet td.center { padding: 10px 12px; text-align: center; }
   table.sheet .row-no {
     width: 44px; text-align: center; font-weight: 800; color: #94a3b8; font-size: 12px;
     background: #f4f8fd !important; border-right: 1px solid #e2ebf5;
   }
   table.sheet .cell-num {
     display: block; padding: 10px 12px; text-align: center; font-weight: 800;
     font-size: 14px; color: var(--navy-900);
   }
   table.sheet td.sticky-left {
     position: sticky; left: 0; z-index: 2; background: #fff;
     box-shadow: 2px 0 6px rgba(15, 23, 42, 0.05);
   }
   table.sheet tbody tr:nth-child(even) td.sticky-left { background: #fafcff; }
   table.sheet tbody tr:hover td.sticky-left { background: #eef6ff; }
   table.sheet thead th.sticky-left { z-index: 5; }
   table.sheet tfoot td {
     background: #f1f6fc; font-weight: 800; color: var(--navy-900);
     padding: 11px 12px; border-top: 2px solid #d7e3f0; border-right: 1px solid #e2ebf5;
   }
   table.sheet tfoot td.sheet-label { text-transform: uppercase; letter-spacing: 0.4px; font-size: 11.5px; }
   .predikat-pill {
     display: inline-flex; align-items: center; justify-content: center; min-width: 46px;
     padding: 3px 9px; border-radius: 6px; font-weight: 800; font-size: 11.5px; border: 1px solid transparent;
   }
   .pred-a { background: #dcfce7; color: #15803d; border-color: #bbf7d0; }
   .pred-b { background: #dbeafe; color: #1d4ed8; border-color: #bfdbfe; }
   .pred-c { background: #fef9c3; color: #a16207; border-color: #fde68a; }
   .pred-d { background: #ffedd5; color: #c2410c; border-color: #fed7aa; }
   .pred-e { background: #fee2e2; color: #b91c1c; border-color: #fecaca; }

   .btn {
     font-family: inherit; font-size: 13px; font-weight: 700; border: none; border-radius: 10px; padding: 9px 14px;
     cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; text-decoration: none;
     transition: transform 0.2s var(--ease-spring), box-shadow 0.2s var(--ease-out), background 0.2s;
   }
   .btn:hover { transform: translateY(-1.5px); }
   .btn:active { transform: translateY(0) scale(0.97); }
   .btn-primary { background: linear-gradient(135deg, var(--blue-600), #1d4ed8); color: #fff; box-shadow: 0 6px 16px rgba(37, 99, 235, 0.24); }
   .btn-success { background: linear-gradient(135deg, var(--green-600), #15803d); color: #fff; box-shadow: 0 6px 16px rgba(22, 163, 74, 0.24); }
   .btn-purple { background: linear-gradient(135deg, var(--purple-600), #6d28d9); color: #fff; box-shadow: 0 6px 16px rgba(124, 58, 237, 0.24); }
   .btn-soft { background: #eef2f6; color: var(--text-main); }
   .btn-soft:hover { background: #e2e8f0; }
   .btn-sm { padding: 7px 12px; font-size: 12px; border-radius: 9px; }

   .badge { display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; }
   .b-blue { background: var(--blue-50); color: var(--blue-600); }
   .b-green { background: var(--green-50); color: var(--green-600); }
   .b-purple { background: var(--purple-50); color: var(--purple-600); }
   .b-orange { background: var(--orange-50); color: var(--orange-600); }

   .toast {
     position: fixed; bottom: 24px; right: 22px; background: var(--navy-950); color: #fff; padding: 12px 16px;
     border-radius: 12px; font-size: 13px; font-weight: 600; box-shadow: 0 14px 30px rgba(15, 23, 42, 0.28); z-index: 120;
     display: inline-flex; align-items: center; gap: 8px; opacity: 0; transform: translateY(14px); pointer-events: none;
     transition: opacity 0.24s var(--ease-out), transform 0.24s var(--ease-out);
   }
   .toast.show { opacity: 1; transform: translateY(0); }

   .empty-box { text-align: center; padding: 30px 16px; color: var(--text-muted); display: grid; justify-items: center; gap: 8px; font-size: 13.5px; }

   @media (max-width: 780px) {
     body { padding-bottom: 86px; }
     .desktop-nav { display: none; }
     .bottom-nav {
       display: grid; grid-template-columns: repeat(3, 1fr); position: fixed; bottom: 0; left: 0; right: 0; z-index: 60;
       background: rgba(255, 255, 255, 0.95); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
       border-top: 1px solid var(--border); padding: 6px 8px calc(6px + env(safe-area-inset-bottom));
       box-shadow: 0 -8px 24px rgba(15, 23, 42, 0.08);
     }
     .bottom-btn {
       border: none; background: transparent; color: var(--text-muted); font-family: inherit; font-size: 11px;
       font-weight: 700; padding: 6px 4px; border-radius: 10px; cursor: pointer;
       display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; position: relative;
       transition: color 0.2s, transform 0.2s var(--ease-spring), background 0.2s;
     }
     .bottom-btn.active { color: var(--blue-600); background: var(--blue-50); }
     .bottom-btn.active .ms { font-variation-settings: "FILL" 1, "wght" 600, "GRAD" 0, "opsz" 24; transform: translateY(-1px); }
     .bottom-dot {
       position: absolute; top: 4px; right: calc(50% - 20px); min-width: 16px; height: 16px; padding: 0 4px;
       border-radius: 999px; background: var(--purple-600); color: #fff; font-size: 10px; font-weight: 800;
       display: inline-flex; align-items: center; justify-content: center;
     }
     .classroom-hero-grid, .summary-strip, .submit-fields { grid-template-columns: 1fr; }
     .student-chip { display: none; }
     .toast { bottom: 82px; left: 16px; right: 16px; justify-content: center; }
   }

   @media (prefers-reduced-motion: reduce) {
     *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; }
   }
</style>

<header class="topbar">
  <div class="topbar-inner">
    <a href="/siswa" class="brand" onclick="switchTab('belajar'); return false;">
      <div class="brand-badge"><span class="ms ms-fill">menu_book</span></div>
      <div>
        <div class="brand-title">SINBAR <span class="student-pill">SISWA</span></div>
        <div class="brand-sub">Ruang Belajar Mudah &amp; Terarah</div>
      </div>
    </a>

    <div class="topbar-right">
      <select id="classSelect" aria-label="Pilih Kelas" onchange="changeClass(this.value)"></select>
      <span class="student-chip">
        <span class="ms ms-sm" style="color:var(--blue-600);">account_circle</span>
        <span id="studentName">Alya Putri</span>
      </span>
      <a href="/" class="btn btn-soft btn-sm">
        <span class="ms ms-sm">switch_account</span>
        <span>Mode Guru</span>
      </a>
    </div>
  </div>
</header>

<section class="classroom-hero" id="top">
  <div class="container classroom-hero-grid">
    <div>
      <div class="hero-kicker">
        <span class="ms ms-sm">school</span>
        <span id="heroClassInfo">X RPL 1 • Informatika</span>
      </div>
      <h1 id="heroGreeting">Halo, Alya! Yuk lanjutkan belajarmu.</h1>
      <p>
        Ikuti langkah sederhana: <strong>1. Baca materi &amp; tonton video</strong>,
        <strong>2. Catat poin penting</strong>, lalu <strong>3. Kumpulkan tugas &amp; cek nilai</strong>.
      </p>
    </div>

    <div class="hero-progress-box">
      <div style="display:flex; justify-content:space-between; align-items:center; font-size:12.5px; font-weight:700;">
        <span>Progres Materi Selesai</span>
        <span id="heroProgressPct">0%</span>
      </div>
      <div class="progress-track">
        <div class="progress-fill" id="heroProgressBar" style="width:0%"></div>
      </div>
      <div style="font-size:11.5px; opacity:0.85;" id="heroProgressDetail">0 dari 0 materi selesai</div>
    </div>
  </div>
</section>

<div class="container">
  <div class="desktop-nav" role="tablist" aria-label="Menu Siswa">
    <button class="desk-tab active" data-tab="belajar" onclick="switchTab('belajar')">
      <span class="ms">menu_book</span>
      <span>Materi Belajar</span>
      <span class="count-badge" id="deskCntMateri">0</span>
    </button>
    <button class="desk-tab" data-tab="tugas" onclick="switchTab('tugas')">
      <span class="ms">assignment</span>
      <span>Tugas Kelas</span>
      <span class="count-badge" id="deskCntTugas">0</span>
    </button>
    <button class="desk-tab" data-tab="nilai" onclick="switchTab('nilai')">
      <span class="ms">grade</span>
      <span>Nilai &amp; Progres</span>
    </button>
  </div>

  <main id="studentView"></main>
</div>

<nav class="bottom-nav" aria-label="Navigasi Bawah Siswa">
  <button class="bottom-btn active" data-tab="belajar" onclick="switchTab('belajar')">
    <span class="ms">menu_book</span>
    <span>Materi</span>
  </button>
  <button class="bottom-btn" data-tab="tugas" onclick="switchTab('tugas')">
    <span class="bottom-dot" id="mobCntTugas">0</span>
    <span class="ms">assignment</span>
    <span>Tugas</span>
  </button>
  <button class="bottom-btn" data-tab="nilai" onclick="switchTab('nilai')">
    <span class="ms">grade</span>
    <span>Nilai</span>
  </button>
</nav>

<div class="toast" id="toast">
  <span class="ms ms-sm" id="toastIcon">check_circle</span>
  <span id="toastMsg"></span>
</div>
`;
