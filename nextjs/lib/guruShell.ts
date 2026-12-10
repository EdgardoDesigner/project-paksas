// Markup + CSS for the Guru workspace, faithfully ported from the reference design.
// The interactive behaviour lives in /public/guru-app.js and is attached on mount.

export const guruShellHtml = String.raw`<style>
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
     --green-600: #16a34a;
     --green-50: #f0fdf4;
     --orange-600: #ea580c;
     --orange-50: #fff7ed;
     --red-600: #dc2626;
     --red-50: #fef2f2;
     --bg-page: #f4f7fb;
     --surface: #ffffff;
     --text-main: #0f172a;
     --text-muted: #64748b;
     --border: #e2e8f0;
     --radius-xl: 22px;
     --radius-lg: 18px;
     --radius-md: 12px;
     --radius-sm: 9px;
     --shadow-card: 0 12px 32px -8px rgba(15, 23, 42, 0.07), 0 2px 6px rgba(15, 23, 42, 0.03);
     --shadow-hover: 0 20px 38px -10px rgba(17, 42, 82, 0.14), 0 4px 12px rgba(15, 23, 42, 0.05);
     --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
     --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
   }

   * { box-sizing: border-box; margin: 0; padding: 0; }
   html { scroll-behavior: smooth; }
   body {
     font-family: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif;
     background:
       radial-gradient(circle at 12% 8%, rgba(37, 99, 235, 0.06), transparent 36%),
       radial-gradient(circle at 88% 18%, rgba(124, 58, 237, 0.05), transparent 34%),
       var(--bg-page);
     color: var(--text-main);
     line-height: 1.55;
     min-height: 100vh;
   }

   .ms {
     font-family: "Material Symbols Rounded";
     font-weight: normal; font-style: normal; font-size: 20px; line-height: 1;
     letter-spacing: normal; text-transform: none; display: inline-flex;
     align-items: center; justify-content: center; white-space: nowrap;
     word-wrap: normal; direction: ltr; user-select: none;
     font-variation-settings: "FILL" 0, "wght" 500, "GRAD" 0, "opsz" 24;
   }
   .ms-fill { font-variation-settings: "FILL" 1, "wght" 500, "GRAD" 0, "opsz" 24; }
   .ms-sm { font-size: 16px; }
   .ms-lg { font-size: 24px; }

   .topbar {
     position: sticky; top: 0; z-index: 40;
     background: rgba(255, 255, 255, 0.88);
     backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
     border-bottom: 1px solid rgba(226, 232, 240, 0.85);
   }
   .topbar-inner {
     max-width: 1280px; margin: 0 auto; padding: 12px 20px;
     display: flex; align-items: center; justify-content: space-between;
     gap: 14px; flex-wrap: wrap;
   }
   .brand { display: flex; align-items: center; gap: 12px; text-decoration: none; color: var(--navy-900); }
   .brand-badge {
     width: 40px; height: 40px; border-radius: 12px;
     background: linear-gradient(145deg, var(--navy-900), var(--blue-600));
     color: #fff; display: grid; place-items: center;
     box-shadow: 0 8px 18px rgba(37, 99, 235, 0.24);
     transition: transform 0.25s var(--ease-spring);
   }
   .brand:hover .brand-badge { transform: translateY(-1px) scale(1.04); }
   .brand-title { font-weight: 800; font-size: 16px; line-height: 1.15; display: flex; align-items: center; gap: 6px; }
   .brand-sub { font-size: 11.5px; color: var(--text-muted); font-weight: 500; }
   .role-pill {
     background: var(--blue-50); color: var(--blue-600); border: 1px solid var(--blue-100);
     font-size: 10.5px; font-weight: 800; letter-spacing: 0.4px; padding: 3px 9px; border-radius: 999px;
   }
   .topbar-controls { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
   .input-group { position: relative; display: inline-flex; align-items: center; }
   .input-group .ms { position: absolute; left: 11px; color: var(--text-muted); pointer-events: none; }
   .input-group input { padding-left: 36px !important; }

   select, input[type="text"], input[type="number"], input[type="url"], input[type="date"], textarea {
     font-family: inherit; font-size: 13.5px; color: var(--text-main); background: #fff;
     border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 9px 12px; outline: none;
     transition: border-color 0.2s var(--ease-out), box-shadow 0.2s var(--ease-out), background 0.2s;
   }
   select:hover, input:hover, textarea:hover { border-color: #cbd5e1; }
   select:focus, input:focus, textarea:focus { border-color: var(--blue-600); box-shadow: 0 0 0 3.5px rgba(37, 99, 235, 0.14); }
   textarea { resize: vertical; min-height: 92px; }

   .btn {
     font-family: inherit; font-size: 13px; font-weight: 700; border: none; border-radius: 10px;
     padding: 9px 15px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center;
     gap: 7px; text-decoration: none;
     transition: transform 0.2s var(--ease-spring), box-shadow 0.2s var(--ease-out), background 0.2s var(--ease-out), border-color 0.2s;
   }
   .btn:hover { transform: translateY(-1.5px); }
   .btn:active { transform: translateY(0) scale(0.97); }
   .btn-primary { background: linear-gradient(135deg, var(--blue-600), #1d4ed8); color: #fff; box-shadow: 0 6px 16px rgba(37, 99, 235, 0.25); }
   .btn-primary:hover { box-shadow: 0 10px 22px rgba(37, 99, 235, 0.34); }
   .btn-navy { background: linear-gradient(135deg, var(--navy-800), var(--navy-950)); color: #fff; box-shadow: 0 6px 16px rgba(17, 42, 82, 0.2); }
   .btn-purple { background: linear-gradient(135deg, var(--purple-600), #6d28d9); color: #fff; box-shadow: 0 6px 16px rgba(124, 58, 237, 0.24); }
   .btn-success { background: linear-gradient(135deg, var(--green-600), #15803d); color: #fff; box-shadow: 0 6px 16px rgba(22, 163, 74, 0.24); }
   .btn-ghost { background: #fff; color: var(--text-main); border: 1px solid var(--border); }
   .btn-ghost:hover { background: #f8fafc; border-color: #cbd5e1; }
   .hero-strip .btn-ghost { background: rgba(255, 255, 255, 0.1); color: #fff; border-color: rgba(255, 255, 255, 0.28); backdrop-filter: blur(6px); }
   .hero-strip .btn-ghost:hover { background: rgba(255, 255, 255, 0.18); }
   .btn-danger-soft { background: var(--red-50); color: var(--red-600); border: 1px solid #fecaca; }
   .btn-danger-soft:hover { background: #fee2e2; }
   .btn-sm { padding: 6px 11px; font-size: 12px; border-radius: 8px; }

   .hero-strip {
     position: relative; overflow: hidden;
     background:
       linear-gradient(to right, rgba(255, 255, 255, 0.055) 1px, transparent 1px),
       linear-gradient(to bottom, rgba(255, 255, 255, 0.055) 1px, transparent 1px),
       linear-gradient(125deg, var(--navy-950) 0%, var(--navy-800) 55%, var(--navy-700) 100%);
     background-size: 40px 40px, 40px 40px, cover;
     color: #fff; padding: 28px 20px; border-bottom: 1px solid rgba(255, 255, 255, 0.08);
   }
   .hero-strip::after {
     content: ""; position: absolute; right: -80px; top: -90px; width: 280px; height: 280px;
     border-radius: 999px; background: radial-gradient(circle, rgba(96, 165, 250, 0.22), transparent 70%); pointer-events: none;
   }
   .hero-inner {
     position: relative; z-index: 1; max-width: 1280px; margin: 0 auto;
     display: flex; align-items: center; justify-content: space-between; gap: 18px; flex-wrap: wrap;
   }
   .hero-tag {
     display: inline-flex; align-items: center; gap: 6px; background: rgba(255, 255, 255, 0.12);
     border: 1px solid rgba(255, 255, 255, 0.22); padding: 5px 12px; border-radius: 999px;
     font-size: 12px; font-weight: 600; margin-bottom: 8px;
   }
   .hero-inner h1 { font-size: clamp(22px, 3vw, 30px); font-weight: 800; letter-spacing: -0.02em; }
   .hero-inner p { color: rgba(255, 255, 255, 0.84); font-size: 14px; margin-top: 4px; }

   .workspace {
     max-width: 1280px; margin: 24px auto 60px; padding: 0 20px;
     display: grid; grid-template-columns: 255px 1fr; gap: 22px; align-items: start;
   }
   .sidebar {
     background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg);
     padding: 14px; box-shadow: var(--shadow-card); position: sticky; top: 86px;
   }
   .nav-menu { display: grid; gap: 5px; }
   .nav-item {
     width: 100%; text-align: left; background: transparent; border: 1px solid transparent;
     padding: 10px 12px; border-radius: 11px; font-family: inherit; font-size: 13.5px; font-weight: 600;
     color: var(--text-muted); cursor: pointer; display: flex; align-items: center; justify-content: space-between;
     gap: 8px; transition: all 0.2s var(--ease-out);
   }
   .nav-item-left { display: inline-flex; align-items: center; gap: 10px; }
   .nav-item:hover { background: #f8fafc; color: var(--text-main); transform: translateX(2px); }
   .nav-item.active { background: var(--blue-50); border-color: var(--blue-100); color: var(--blue-600); font-weight: 700; }
   .nav-item.active .ms { font-variation-settings: "FILL" 1, "wght" 600, "GRAD" 0, "opsz" 24; }
   .count-pill { font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 999px; background: #eef2f6; color: var(--text-main); transition: background 0.2s, color 0.2s; }
   .nav-item.active .count-pill { background: var(--blue-600); color: #fff; }
   .sidebar-tip {
     margin-top: 14px; padding: 12px; border-radius: 12px; background: #f8fafc;
     border: 1px dashed #cbd5e1; font-size: 12px; color: var(--text-muted);
     display: flex; gap: 9px; align-items: flex-start;
   }
   .sidebar-tip .ms { color: var(--blue-600); flex-shrink: 0; margin-top: 1px; }

   @keyframes tabFadeUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
   .tab-animate { animation: tabFadeUp 0.32s var(--ease-out) both; }

   .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 20px; }
   .kpi-card {
     background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg);
     padding: 18px; box-shadow: var(--shadow-card); position: relative; overflow: hidden;
     transition: transform 0.24s var(--ease-out), box-shadow 0.24s var(--ease-out), border-color 0.24s;
   }
   .kpi-card:hover { transform: translateY(-3px); box-shadow: var(--shadow-hover); border-color: #cbd5e1; }
   .kpi-card::before { content: ""; position: absolute; top: 0; left: 0; right: 0; height: 4px; background: var(--blue-600); }
   .kpi-card.green::before { background: var(--green-600); }
   .kpi-card.purple::before { background: var(--purple-600); }
   .kpi-card.orange::before { background: var(--orange-600); }
   .kpi-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
   .kpi-label { font-size: 11.5px; font-weight: 800; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.45px; }
   .kpi-icon { width: 36px; height: 36px; border-radius: 10px; background: var(--blue-50); color: var(--blue-600); display: grid; place-items: center; }
   .kpi-card.green .kpi-icon { background: var(--green-50); color: var(--green-600); }
   .kpi-card.purple .kpi-icon { background: var(--purple-50); color: var(--purple-600); }
   .kpi-card.orange .kpi-icon { background: var(--orange-50); color: var(--orange-600); }
   .kpi-value { font-size: 28px; font-weight: 800; color: var(--navy-900); margin: 8px 0 2px; letter-spacing: -0.02em; }
   .kpi-hint { font-size: 12px; color: var(--text-muted); }

   .panel {
     background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg);
     padding: 22px; box-shadow: var(--shadow-card); margin-bottom: 20px; transition: box-shadow 0.25s var(--ease-out);
   }
   .panel-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 16px; }
   .panel-title { font-size: 17.5px; font-weight: 800; color: var(--navy-900); letter-spacing: -0.01em; }
   .panel-sub { font-size: 13px; color: var(--text-muted); }

   .progress-track { position: relative; height: 12px; background: #e2e8f0; border-radius: 999px; overflow: hidden; margin: 10px 0 7px; }
   .progress-fill {
     position: relative; height: 100%; background: linear-gradient(90deg, var(--blue-600), var(--green-600));
     border-radius: 999px; transition: width 0.55s var(--ease-out); overflow: hidden;
   }
   .progress-fill::after {
     content: ""; position: absolute; inset: 0;
     background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.35), transparent);
     transform: translateX(-100%); animation: shimmer 2.4s infinite;
   }
   @keyframes shimmer { 100% { transform: translateX(100%); } }

   .quick-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
   .quick-card {
     background: #f8fafc; border: 1px solid var(--border); border-radius: var(--radius-md); padding: 16px; cursor: pointer;
     transition: transform 0.22s var(--ease-out), border-color 0.22s var(--ease-out), background 0.22s, box-shadow 0.22s;
   }
   .quick-card:hover { background: #fff; border-color: var(--blue-500); transform: translateY(-3px); box-shadow: var(--shadow-hover); }
   .quick-card:hover .quick-arrow { transform: translateX(3px); color: var(--blue-600); }
   .quick-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
   .quick-icon-wrap { width: 36px; height: 36px; border-radius: 10px; background: var(--blue-50); color: var(--blue-600); display: grid; place-items: center; }
   .quick-arrow { color: var(--text-muted); transition: transform 0.2s var(--ease-out), color 0.2s; }

   .table-wrap { overflow-x: auto; border: 1px solid var(--border); border-radius: var(--radius-md); }
   table { width: 100%; border-collapse: collapse; font-size: 13.5px; background: #fff; }
   th { background: #f8fafc; color: var(--navy-900); font-weight: 700; text-align: left; padding: 12px 14px; border-bottom: 1px solid var(--border); white-space: nowrap; }
   td { padding: 11px 14px; border-bottom: 1px solid #f1f5f9; vertical-align: middle; transition: background 0.15s; }
   tbody tr:hover td { background: #fafcff; }
   tr:last-child td { border-bottom: none; }
   .sticky-col { position: sticky; left: 0; background: #fff; z-index: 2; box-shadow: 2px 0 8px rgba(15, 23, 42, 0.04); }
   tbody tr:hover .sticky-col { background: #fafcff; }
   th.sticky-col { background: #f8fafc; z-index: 3; }
   .grade-input { width: 78px; text-align: center; font-weight: 700; padding: 7px 8px !important; }
   .grade-input.invalid { border-color: var(--red-600) !important; background: var(--red-50); color: var(--red-600); animation: shakeX 0.28s var(--ease-out); }
   .grade-input.dirty { border-color: var(--orange-600); background: var(--orange-50); }
   @keyframes shakeX { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-4px); } 75% { transform: translateX(4px); } }

   .badge { display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 999px; font-size: 11.5px; font-weight: 700; }
   .b-green { background: var(--green-50); color: var(--green-600); }
   .b-orange { background: var(--orange-50); color: var(--orange-600); }
   .b-blue { background: var(--blue-50); color: var(--blue-600); }
   .b-gray { background: #f1f5f9; color: var(--text-muted); }

   .form-grid-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; }
   .field { display: flex; flex-direction: column; gap: 6px; margin-bottom: 12px; }
   .field label { font-size: 13px; font-weight: 700; color: var(--navy-900); }

   .material-list { display: grid; gap: 16px; }
   .material-card { border: 1px solid var(--border); border-left: 4px solid var(--purple-600); border-radius: var(--radius-md); padding: 18px; background: #fff; transition: transform 0.2s var(--ease-out), box-shadow 0.2s var(--ease-out); }
   .material-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-hover); }
   .material-media { margin-top: 14px; display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px; }
   .material-media img { width: 100%; max-height: 240px; object-fit: cover; border-radius: 10px; border: 1px solid var(--border); }
   .video-box { position: relative; padding-bottom: 56.25%; height: 0; border-radius: 10px; overflow: hidden; border: 1px solid var(--border); background: #0f172a; }
   .video-box iframe { position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: 0; }

   .modal-backdrop {
     position: fixed; inset: 0; background: rgba(15, 23, 42, 0.52); backdrop-filter: blur(4px);
     display: flex; align-items: center; justify-content: center; padding: 16px; z-index: 100;
     opacity: 0; visibility: hidden; pointer-events: none; transition: opacity 0.22s var(--ease-out), visibility 0.22s;
   }
   .modal-backdrop.open { opacity: 1; visibility: visible; pointer-events: auto; }
   .modal-card {
     background: #fff; border-radius: var(--radius-xl); width: 100%; max-width: 520px; padding: 24px;
     box-shadow: 0 28px 70px rgba(15, 23, 42, 0.28); max-height: 90vh; overflow-y: auto;
     transform: scale(0.95) translateY(10px); transition: transform 0.26s var(--ease-spring);
   }
   .modal-backdrop.open .modal-card { transform: scale(1) translateY(0); }
   .toast {
     position: fixed; bottom: 22px; right: 22px; background: var(--navy-950); color: #fff;
     padding: 12px 16px; border-radius: 12px; font-size: 13px; font-weight: 600;
     box-shadow: 0 14px 30px rgba(15, 23, 42, 0.28); z-index: 120; display: inline-flex;
     align-items: center; gap: 8px; opacity: 0; transform: translateY(14px); pointer-events: none;
     transition: opacity 0.24s var(--ease-out), transform 0.24s var(--ease-out);
   }
   .toast.show { opacity: 1; transform: translateY(0); }
   .empty-state { text-align: center; padding: 32px 16px; color: var(--text-muted); font-size: 14px; display: grid; justify-items: center; gap: 8px; }

   /* Bottom nav khusus mobile (disembunyikan di desktop) */
   .guru-bottom-nav { display: none; }

   @media (max-width: 960px) {
     .workspace { grid-template-columns: 1fr; }
     .sidebar { position: static; }
     .nav-menu { grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); }
     .kpi-grid { grid-template-columns: repeat(2, 1fr); }
     .quick-grid, .form-grid-2 { grid-template-columns: 1fr; }
   }

   /* ===== Mobile: sidebar diganti bottom navigation ===== */
   @media (max-width: 820px) {
     body { padding-bottom: 82px; }
     .sidebar { display: none; }
     .workspace { grid-template-columns: 1fr; margin: 14px auto 90px; padding: 0 12px; gap: 0; }

     .guru-bottom-nav {
       display: grid; grid-template-columns: repeat(5, 1fr);
       position: fixed; bottom: 0; left: 0; right: 0; z-index: 70;
       background: rgba(255, 255, 255, 0.96);
       backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
       border-top: 1px solid var(--border);
       padding: 6px 4px calc(6px + env(safe-area-inset-bottom));
       box-shadow: 0 -8px 24px rgba(15, 23, 42, 0.08);
     }
     .gnav-btn {
       border: none; background: transparent; color: var(--text-muted);
       font-family: inherit; font-size: 10.5px; font-weight: 700;
       padding: 5px 2px; border-radius: 10px; cursor: pointer;
       display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px;
       transition: color 0.2s var(--ease-out), background 0.2s var(--ease-out);
     }
     .gnav-btn.active { color: var(--blue-600); background: var(--blue-50); }
     .gnav-btn.active .ms { font-variation-settings: "FILL" 1, "wght" 600, "GRAD" 0, "opsz" 24; }

     .topbar-inner { padding: 10px 12px; gap: 8px; }
     .brand-badge { width: 34px; height: 34px; border-radius: 10px; }
     .brand-title { font-size: 14.5px; }
     .brand-sub { display: none; }
     .topbar-controls { width: 100%; gap: 8px; }
     .topbar-controls #classSelector { flex: 1 1 150px; min-width: 0; }
     .topbar-controls .input-group { flex: 1 1 150px; }
     .topbar-controls .input-group input { width: 100% !important; }
     .topbar-controls .btn { flex: 0 0 auto; }

     .hero-strip { padding: 20px 14px; }
     .hero-inner { gap: 12px; }
     .hero-inner h1 { font-size: 22px; }
     .hero-inner p { font-size: 13px; }
     .hero-inner > div:last-child { width: 100%; }
     .hero-inner > div:last-child .btn { flex: 1 1 auto; }

     .panel { padding: 16px; }
     .panel-title { font-size: 16px; }
     .kpi-grid { gap: 12px; }
     .kpi-card { padding: 14px; }
     .kpi-value { font-size: 24px; }
     .modal-card { padding: 18px; }
     .toast { bottom: 84px; left: 16px; right: 16px; justify-content: center; }
   }

   @media (max-width: 540px) {
     .kpi-grid { grid-template-columns: 1fr; }
   }
   /* Layar sangat kecil: tombol topbar jadi ikon saja agar tidak berdesakan */
   @media (max-width: 460px) {
     .topbar-controls .btn span:not(.ms) { display: none; }
     .topbar-controls .btn { padding: 9px 11px; }
   }
   @media (prefers-reduced-motion: reduce) {
     *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; }
   }
</style>

<header class="topbar">
  <div class="topbar-inner">
    <a href="/" class="brand" onclick="switchTab('overview'); return false;">
      <div class="brand-badge"><span class="ms ms-fill">menu_book</span></div>
      <div>
        <div class="brand-title">SINBAR <span class="role-pill">GURU</span></div>
        <div class="brand-sub">Sistem Informatika Forum Belajar</div>
      </div>
    </a>

    <div class="topbar-controls">
      <select id="classSelector" aria-label="Pilih Kelas Aktif" onchange="changeActiveClass(this.value)"></select>
      <div class="input-group">
        <span class="ms ms-sm">search</span>
        <input type="text" id="searchInput" placeholder="Cari siswa / NIS..." oninput="renderCurrentTab()" style="width: 190px;" />
      </div>
      <button class="btn btn-primary" onclick="openModal('classModal')">
        <span class="ms ms-sm">add</span>
        <span>Tambah Kelas</span>
      </button>
      <a href="/siswa" class="btn btn-ghost btn-sm">
        <span class="ms ms-sm">switch_account</span>
        <span>Mode Siswa</span>
      </a>
    </div>
  </div>
</header>

<section class="hero-strip" id="top">
  <div class="hero-inner">
    <div>
      <div class="hero-tag">
        <span class="ms ms-sm">school</span>
        <span id="heroClassBadge">Kelas Aktif</span>
      </div>
      <h1 id="heroTitle">Workspace Guru</h1>
      <p id="heroDesc">Kelola kelas, materi lengkap, daftar siswa, tugas, dan input nilai cepat.</p>
    </div>
    <div style="display:flex; gap:10px; flex-wrap:wrap;">
      <button class="btn btn-primary" onclick="switchTab('grades')">
        <span class="ms ms-sm">bolt</span>
        <span>Input Nilai Cepat</span>
      </button>
      <button class="btn btn-ghost" onclick="switchTab('materials')">
        <span class="ms ms-sm">play_circle</span>
        <span>Kelola Materi</span>
      </button>
    </div>
  </div>
</section>

<div class="workspace">
  <aside class="sidebar">
    <div class="nav-menu">
      <button class="nav-item active" data-tab="overview" onclick="switchTab('overview')">
        <span class="nav-item-left"><span class="ms">dashboard</span><span>Ringkasan</span></span>
      </button>
      <button class="nav-item" data-tab="grades" onclick="switchTab('grades')">
        <span class="nav-item-left"><span class="ms">edit_note</span><span>Input Nilai</span></span>
        <span class="count-pill" id="pillStudents">0</span>
      </button>
      <button class="nav-item" data-tab="students" onclick="switchTab('students')">
        <span class="nav-item-left"><span class="ms">group</span><span>Daftar Siswa</span></span>
      </button>
      <button class="nav-item" data-tab="materials" onclick="switchTab('materials')">
        <span class="nav-item-left"><span class="ms">perm_media</span><span>Materi (Foto &amp; YT)</span></span>
        <span class="count-pill" id="pillMaterials">0</span>
      </button>
      <button class="nav-item" data-tab="assignments" onclick="switchTab('assignments')">
        <span class="nav-item-left"><span class="ms">assignment</span><span>Tugas &amp; Kumpul</span></span>
        <span class="count-pill" id="pillAssignments">0</span>
      </button>
    </div>

    <div class="sidebar-tip">
      <span class="ms ms-sm">lightbulb</span>
      <div>
        <strong>Alur Cepat:</strong> Ketik nilai (0&ndash;100), tekan <code>Tab</code> / <code>Enter</code>, lalu klik <em>Simpan Semua</em>.
      </div>
    </div>
  </aside>

  <main id="tabContent"></main>
</div>

<nav class="guru-bottom-nav" aria-label="Navigasi Guru">
  <button class="gnav-btn active" data-tab="overview" onclick="switchTab('overview')">
    <span class="ms">dashboard</span>
    <span>Ringkasan</span>
  </button>
  <button class="gnav-btn" data-tab="grades" onclick="switchTab('grades')">
    <span class="ms">edit_note</span>
    <span>Nilai</span>
  </button>
  <button class="gnav-btn" data-tab="students" onclick="switchTab('students')">
    <span class="ms">group</span>
    <span>Siswa</span>
  </button>
  <button class="gnav-btn" data-tab="materials" onclick="switchTab('materials')">
    <span class="ms">perm_media</span>
    <span>Materi</span>
  </button>
  <button class="gnav-btn" data-tab="assignments" onclick="switchTab('assignments')">
    <span class="ms">assignment</span>
    <span>Tugas</span>
  </button>
</nav>

<div class="modal-backdrop" id="classModal" onclick="if(event.target===this)closeModal('classModal')">
  <div class="modal-card">
    <div class="panel-header">
      <div>
        <div class="panel-title">Tambah Kelas Baru</div>
        <div class="panel-sub">Buat kelas &amp; mata pelajaran yang kamu ampu</div>
      </div>
      <button class="btn btn-ghost btn-sm" onclick="closeModal('classModal')" aria-label="Tutup modal">
        <span class="ms ms-sm">close</span>
      </button>
    </div>
    <form onsubmit="handleAddClass(event)">
      <div class="field">
        <label>Nama Kelas *</label>
        <input type="text" id="newClassName" placeholder="Contoh: XI RPL A" required />
      </div>
      <div class="field">
        <label>Mata Pelajaran *</label>
        <input type="text" id="newClassSubject" placeholder="Contoh: Pemrograman Web" required />
      </div>
      <div class="field">
        <label>Tahun Ajaran / Semester</label>
        <input type="text" id="newClassTerm" value="2026/2027 • Genap" />
      </div>
      <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px;">
        <button type="button" class="btn btn-ghost" onclick="closeModal('classModal')">Batal</button>
        <button type="submit" class="btn btn-primary">
          <span class="ms ms-sm">check</span>
          <span>Simpan Kelas</span>
        </button>
      </div>
    </form>
  </div>
</div>

<div class="toast" id="toast">
  <span class="ms ms-sm" id="toastIcon">check_circle</span>
  <span id="toastText"></span>
</div>`;
