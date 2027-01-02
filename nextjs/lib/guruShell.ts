// Markup + CSS for the Guru workspace, faithfully ported from the reference design.
// The interactive behaviour lives in /public/guru-app.js and is attached on mount.

export const guruShellHtml = String.raw`<style>
   :root {
     --navy-950: #0F2A5C;
     --navy-900: #0F2A5C;
     --navy-800: #173768;
     --navy-700: #1e447d;
     --blue-600: #2456E0;
     --blue-500: #3b82f6;
     --blue-50: #E4ECFD;
     --blue-100: #D4E0FA;
     --purple-600: #7c3aed;
     --purple-50: #f5f3ff;
     --green-600: #146C3A;
     --green-50: #E3F5EA;
     --orange-600: #9A3412;
     --orange-50: #FDEBD9;
     --red-600: #dc2626;
     --red-50: #fef2f2;
     --bg-page: #F6F8FB;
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

   select, input:not([type]), input[type="search"], input[type="text"], input[type="number"], input[type="url"], input[type="date"], textarea {
     font-family: inherit; font-size: 13.5px; color: var(--text-main); background: #fff;
     border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 9px 12px; outline: none;
     transition: border-color 0.2s var(--ease-out), box-shadow 0.2s var(--ease-out), background 0.2s;
   }
   select:hover, input:hover, textarea:hover { border-color: #cbd5e1; }
   select:focus, input:focus, textarea:focus { border-color: var(--blue-600); box-shadow: 0 0 0 3.5px rgba(37, 99, 235, 0.14); }
   textarea { resize: vertical; min-height: 92px; }
   input[type="file"] { width: 100%; padding: 8px; border: 1px solid var(--border); border-radius: var(--radius-sm); background: #fff; color: var(--text-main); font: inherit; }
   input[type="file"]::file-selector-button { margin-right: 10px; padding: 7px 10px; border: 0; border-radius: 7px; background: var(--blue-50); color: var(--blue-600); font: inherit; font-weight: 700; cursor: pointer; }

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

   /* Kartu kelas mengikuti mockup guru; kontennya tetap diisi dari API guru. */
   .teacher-classes-panel { padding: 22px; }
   .teacher-course-grid { display: grid; grid-template-columns: repeat(3, minmax(220px, 1fr)); gap: 16px; align-items: stretch; }
   .teacher-course-card {
     width: 100%; min-width: 0; min-height: 188px; padding: 18px; border: 1px solid var(--border);
     border-top: 6px solid var(--course-color, var(--blue-600)); border-radius: 14px; background: var(--surface);
     color: var(--text-main); text-align: left; font: inherit; cursor: pointer;
     display: flex; flex-direction: column; align-items: flex-start; gap: 8px;
     transition: transform .2s var(--ease-out), box-shadow .2s var(--ease-out), border-color .2s;
   }
   .teacher-course-card:hover { transform: translateY(-3px); border-color: #cbd5e1; box-shadow: var(--shadow-hover); }
   .teacher-course-subject { color: var(--navy-900); font-size: 18px; line-height: 1.3; font-weight: 800; }
   .teacher-course-meta, .teacher-course-teacher { color: var(--text-muted); font-size: 13px; }
   .teacher-course-foot { width: 100%; margin-top: auto; padding-top: 12px; border-top: 1px solid var(--border); color: var(--text-muted); font-size: 12px; display: flex; justify-content: space-between; align-items: center; gap: 8px; }
   .teacher-course-badge { padding: 4px 9px; border-radius: 999px; background: var(--orange-50); color: var(--orange-600); font-weight: 700; white-space: nowrap; }
   .teacher-course-card:focus-visible { outline: 3px solid #BFD3FF; outline-offset: 2px; }

   /* Bottom nav khusus mobile (disembunyikan di desktop) */
   .guru-bottom-nav { display: none !important; }

   @media (max-width: 960px) {
     .workspace { grid-template-columns: 1fr; }
     .sidebar { position: static; }
     .nav-menu { grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); }
     .kpi-grid { grid-template-columns: repeat(2, 1fr); }
     .quick-grid, .form-grid-2 { grid-template-columns: 1fr; }
     .teacher-course-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
   }

   /* Navigasi guru tetap memakai sidebar pada semua ukuran layar. */
   @media (max-width: 820px) {
     body { padding-bottom: 0; }
     .sidebar { display: flex; }
     .workspace { grid-template-columns: 1fr; margin: 0; padding: 0; gap: 0; }

     .topbar-inner { padding: 10px 12px; gap: 8px; }
     .brand-badge { width: 34px; height: 34px; border-radius: 10px; }
     .brand-title { font-size: 14.5px; }
     .brand-sub { display: none; }
     .topbar-controls { width: auto; margin-left: auto; gap: 8px; flex-wrap: nowrap; }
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
     .kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; }
     .kpi-card { padding: 12px; }
     .kpi-value { font-size: 23px; }
     .kpi-label { font-size: 10px; }
     .kpi-hint { font-size: 11px; }
     .teacher-course-grid { grid-template-columns: 1fr; }
     .teacher-classes-panel { padding: 14px; }
     .teacher-course-card { min-height: 150px; }
   }
   /* Layar sangat kecil: tombol topbar jadi ikon saja agar tidak berdesakan */
   @media (max-width: 460px) {
     .topbar-controls .btn span:not(.ms) { display: none; }
     .topbar-controls .btn { padding: 9px 11px; }
   }
   @media (prefers-reduced-motion: reduce) {
     *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; }
   }

   /* Tata letak workspace mengikuti mockup guru yang baru. */
   body { background: var(--bg-page); }
   .topbar { background: #fff; border-bottom-color: var(--border); }
   .topbar-inner { max-width: none; min-height: 62px; padding: 8px 18px; }
   .brand-badge { width: 36px; height: 36px; border-radius: 10px; box-shadow: none; }
   .brand-title { letter-spacing: .08em; }
   .brand-sub, .role-pill { display: none; }
   .topbar-controls { gap: 8px; }
   #classSelector { display: none; }
   .topbar-controls .input-group { margin-left: 14px; }
   .topbar-controls .input-group input { width: 190px !important; }
   .topbar-controls > .btn-primary { display: none; }
   .hero-strip { display: none; }
   .workspace { max-width: none; margin: 0; padding: 0; min-height: calc(100vh - 62px); grid-template-columns: 264px minmax(0, 1fr); gap: 0; }
   .workspace { transition: grid-template-columns .28s cubic-bezier(.22,1,.36,1); }
   .workspace.sidebar-is-collapsed { grid-template-columns: 0 minmax(0, 1fr); }
   .workspace.sidebar-is-collapsed .sidebar { width: 0; padding-left: 0; padding-right: 0; overflow: hidden; opacity: 0; transform: translateX(-16px); }
   .sidebar { position: sticky; top: 62px; height: calc(100vh - 62px); border: 0; border-right: 1px solid var(--border); border-radius: 0; box-shadow: none; padding: 14px 12px; display: flex; flex-direction: column; opacity: 1; transform: translateX(0); transition: width .28s, padding .28s, opacity .2s, transform .28s; }
   .nav-menu { display: grid; gap: 4px; }
   .nav-item { min-height: 42px; padding: 8px 12px; border-radius: 9px; font-size: 12px; color: #334155; }
   .nav-item:hover { transform: none; }
   .nav-item.active { background: var(--blue-50); border-color: transparent; color: #1d3fa8; }
   .nav-item .count-pill { background: var(--orange-600); color: #fff; }
   .sidebar-section-title { padding: 20px 12px 6px; color: #64748b; font-size: 9px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; }
   .teacher-class-list { display: grid; gap: 2px; }
   .teacher-sidebar-class { width: 100%; min-height: 40px; padding: 7px 10px; display: flex; align-items: center; gap: 10px; border: 0; border-radius: 9px; background: transparent; color: #334155; text-align: left; font-family: inherit; font-size: 11px; line-height: 1.35; font-weight: 600; cursor: pointer; }
   .teacher-sidebar-class:hover, .teacher-sidebar-class.active { background: #f1f5f9; }
   .teacher-sidebar-dot { flex: 0 0 15px; width: 15px; height: 15px; border-radius: 50%; }
   .teacher-add-class { margin-top: 3px; justify-content: flex-start; color: #1d3fa8; font-size: 11px; }
   .sidebar-tip { margin-top: auto; border: 0; padding: 10px; background: transparent; }
   #tabContent { min-width: 0; padding: 0 28px 38px; }
   .kpi-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
   .class-tabs { min-height: 54px; display: flex; align-items: stretch; gap: 4px; margin: 0 -28px 24px; padding: 0 24px; overflow-x: auto; background: #fff; border-bottom: 1px solid var(--border); }
   .class-tab { flex: 0 0 auto; padding: 0 14px; border: 0; border-bottom: 3px solid transparent; background: transparent; color: #334155; font-family: inherit; font-size: 12px; font-weight: 700; cursor: pointer; }
   .class-tab.active { border-bottom-color: var(--blue-600); color: #1d3fa8; }
   .teacher-page-heading { margin: 0 0 18px; display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
   .teacher-page-heading h1 { color: #0f172a; font-size: 20px; line-height: 1.3; font-weight: 800; }
   .teacher-page-heading p { color: var(--text-muted); font-size: 12px; }
   .teacher-course-card { border-top-width: 4px; border-radius: 12px; box-shadow: none; }
   .teacher-course-card:hover { box-shadow: var(--shadow-hover); }
   .teacher-course-foot { font-size: 11px; }
   .assignment-list { display: grid; gap: 10px; }
   .assignment-row { display: flex; align-items: center; gap: 12px; min-width: 0; padding: 12px; border: 1px solid var(--border); border-radius: 11px; background: #fff; }
   .assignment-icon { flex: 0 0 36px; width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; background: var(--blue-50); color: var(--blue-600); }
   .assignment-copy { flex: 1; min-width: 0; }
   .assignment-copy strong { display: block; overflow: hidden; color: #0f172a; font-size: 12px; text-overflow: ellipsis; white-space: nowrap; }
   .assignment-copy span { display: block; color: var(--text-muted); font-size: 10px; }
   .assignment-stats { display: flex; gap: 16px; text-align: center; }
   .assignment-stats span { display: block; color: var(--text-muted); font-size: 9px; }
   .assignment-stats strong { display: block; font-size: 12px; }
   .assignment-stats .graded { color: var(--green-600); }
   .grading-layout { display: grid; grid-template-columns: minmax(190px, 230px) minmax(0, 1fr) minmax(245px, 285px); gap: 12px; align-items: start; }
   .review-panel { min-width: 0; padding: 16px; }
   .review-panel h2 { margin: 0; color: var(--navy-900); font-size: 14px; font-weight: 800; }
   .review-roster-list { margin-top: 12px; display: grid; gap: 6px; max-height: 62vh; overflow: auto; }
   .review-student { width: 100%; padding: 10px; display: flex; align-items: center; gap: 9px; border: 1px solid transparent; border-radius: 10px; background: #fff; color: var(--text-main); text-align: left; font: inherit; cursor: pointer; }
   .review-student:hover, .review-student.selected { border-color: var(--blue-100); background: var(--blue-50); }
   .review-avatar { flex: 0 0 34px; width: 34px; height: 34px; display: grid; place-items: center; border-radius: 50%; background: #e2e8f0; color: #334155; font-size: 10px; font-weight: 800; }
   .review-student-copy { flex: 1; min-width: 0; }
   .review-student-copy strong, .review-student-copy small { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
   .review-student-copy strong { font-size: 11px; }
   .review-student-copy small { color: var(--text-muted); font-size: 10px; }
   .review-state { flex: 0 0 auto; padding: 3px 6px; border-radius: 999px; background: #eef1f5; color: #475569; font-size: 9px; font-weight: 800; }
   .review-state.submitted { background: var(--blue-50); color: #1d3fa8; }
   .review-state.graded { background: var(--green-50); color: var(--green-600); }
   .review-state.missing { background: #f1f5f9; color: #64748b; }
   .review-content { min-height: 300px; }
   .review-content h2 { color: var(--navy-900); font-size: 18px; line-height: 1.35; }
   .review-muted { margin-top: 6px; color: var(--text-muted); font-size: 12px; }
   .review-answer { margin-top: 18px; padding: 14px; border-radius: 11px; background: #f8fafc; color: #334155; font-size: 13px; line-height: 1.65; white-space: pre-wrap; overflow-wrap: anywhere; }
   .review-link, .review-file { margin-top: 12px; display: flex; align-items: center; gap: 9px; padding: 11px; border: 1px solid var(--border); border-radius: 10px; color: #1d3fa8; font-size: 12px; font-weight: 700; text-decoration: none; overflow-wrap: anywhere; }
   .review-file img { width: 42px; height: 42px; border-radius: 7px; object-fit: cover; }
   .review-filter { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 10px; }
   .review-filter button { padding: 5px 8px; border: 1px solid var(--border); border-radius: 999px; background: #fff; color: #475569; font-family: inherit; font-size: 10px; font-weight: 700; cursor: pointer; }
   .review-filter button.active { border-color: var(--blue-100); background: var(--blue-50); color: #1d3fa8; }
   .grade-form { display: grid; gap: 12px; margin-top: 14px; }
   .grade-form .field { margin-bottom: 0; }
   .grade-form input { width: 100%; }
   .grade-form textarea { min-height: 100px; }
   .grade-result { margin-top: 14px; padding: 12px; border-radius: 10px; background: var(--green-50); color: var(--green-600); font-size: 13px; font-weight: 800; }
   .review-empty { min-height: 240px; display: grid; place-items: center; text-align: center; color: var(--text-muted); font-size: 13px; }
   .review-back { margin-bottom: 12px; }
   .assignment-create { padding: 0; overflow: hidden; }
   .assignment-create summary { min-height: 48px; padding: 0 16px; display: flex; align-items: center; gap: 8px; color: #1d3fa8; font-size: 12px; font-weight: 800; cursor: pointer; list-style: none; }
   .assignment-create summary::-webkit-details-marker { display: none; }
   .assignment-create[open] summary { border-bottom: 1px solid var(--border); }
   .assignment-create form { padding: 16px; }
   .teacher-editor { border-radius: 14px; }
   .teacher-editor-form { display: grid; gap: 0; }
   .teacher-editor-section { padding: 16px; border-bottom: 1px solid var(--border); }
   .teacher-editor-section h2 { margin: 0 0 12px; color: var(--navy-900); font-size: 13px; font-weight: 800; }
   .teacher-editor-section .field:last-child { margin-bottom: 0; }
   .teacher-editor-readonly { min-height: 42px; padding: 11px 12px; border: 1px solid var(--border); border-radius: 9px; background: #f8fafc; color: var(--text-main); font-size: 12px; font-weight: 700; }
   .teacher-editor-actions { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; padding: 14px 16px; }
   .quiz-question-editor { margin-top: 12px; padding: 14px; border: 1px solid var(--border); border-radius: 12px; background: #f8fafc; }
   .quiz-question-editor .card-head h2 { margin: 0; }
   .material-list-editor { display: grid; gap: 12px; }
   .material-builder-grid { display: grid; grid-template-columns: 260px minmax(0, 1fr); gap: 16px; align-items: start; }
   .material-editor-stack { display: grid; gap: 16px; min-width: 0; }
   .material-structure-panel { position: sticky; top: 78px; padding: 16px; }
   .material-structure-kicker { color: var(--text-muted); font-size: 10px; font-weight: 800; letter-spacing: .12em; }
   .material-structure-title { margin-top: 8px; color: var(--navy-900); font-size: 13px; font-weight: 800; line-height: 1.4; }
   .material-tree { display: grid; gap: 3px; margin-top: 16px; }
   .material-tree-group { display: grid; gap: 2px; }
   .material-tree-item, .material-tree-sub { display: flex; align-items: flex-start; gap: 8px; padding: 9px 8px; border-radius: 8px; color: var(--text-main); font-size: 12px; line-height: 1.35; }
   .material-tree-item { background: var(--blue-50); color: var(--blue-600); font-weight: 800; }
   .material-tree-sub { margin-left: 14px; color: var(--text-muted); }
   .material-tree-empty { padding: 12px 8px; color: var(--text-muted); font-size: 12px; line-height: 1.5; }
   .material-structure-note { display: flex; gap: 7px; margin-top: 16px; padding-top: 12px; border-top: 1px solid var(--border); color: var(--text-muted); font-size: 11px; line-height: 1.5; }
   .student-intake-help { grid-column: 1 / -1; display: flex; align-items: center; gap: 7px; margin: -2px 0 4px; color: var(--text-muted); font-size: 11px; line-height: 1.45; }
   .material-editor-card { padding: 16px; }
   .material-card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; }
   .material-card-head h3 { margin: 8px 0 0; color: var(--navy-900); font-size: 17px; line-height: 1.35; }
   .material-card-description { margin: 12px 0 0; color: var(--text-main); font-size: 14px; line-height: 1.65; white-space: pre-wrap; overflow-wrap: anywhere; }
   .material-editor-card .material-media { margin-top: 14px; }
   .teacher-class-section { margin: 0 0 22px; }
   .teacher-class-section h2 { margin: 0 0 10px; color: #1d3fa8; font-size: 12px; font-weight: 800; }
   .teacher-menu-toggle { width: 40px; height: 40px; border: 0; border-radius: 50%; background: transparent; color: #334155; display: grid; place-items: center; cursor: pointer; transition: background .2s; }
   .teacher-menu-toggle:hover { background: #f1f5f9; }
   .hamburger-icon { width: 20px; height: 16px; position: relative; display: block; }
   .hamburger-icon i { position: absolute; left: 0; width: 20px; height: 2px; border-radius: 2px; background: currentColor; transition: top .22s, transform .22s, opacity .16s; }
   .hamburger-icon i:nth-child(1) { top: 1px; }
   .hamburger-icon i:nth-child(2) { top: 7px; }
   .hamburger-icon i:nth-child(3) { top: 13px; }
   .teacher-menu-toggle:not(.is-collapsed) .hamburger-icon i:nth-child(1) { top: 7px; transform: rotate(45deg); }
   .teacher-menu-toggle:not(.is-collapsed) .hamburger-icon i:nth-child(2) { opacity: 0; transform: translateX(-5px); }
   .teacher-menu-toggle:not(.is-collapsed) .hamburger-icon i:nth-child(3) { top: 7px; transform: rotate(-45deg); }
   .teacher-breadcrumb { flex: 1; min-width: 0; margin-left: 12px; overflow: hidden; color: #475569; font-size: 11px; text-overflow: ellipsis; white-space: nowrap; }
   .teacher-profile { min-height: 40px; padding: 3px 10px 3px 4px; display: inline-flex; align-items: center; gap: 8px; border: 1px solid var(--border); border-radius: 999px; background: #f8fafc; color: #0f172a; font-family: inherit; font-size: 11px; cursor: pointer; }
   .teacher-profile span { width: 30px; height: 30px; display: grid; place-items: center; border-radius: 50%; background: #0f766e; color: white; font-size: 11px; font-weight: 800; }
   .teacher-logout { min-height: 38px; padding: 0 10px; display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--border); border-radius: 9px; background: #fff; color: #475569; font-family: inherit; font-size: 11px; font-weight: 700; cursor: pointer; }
   @media (max-width: 780px) {
     .topbar-inner { min-height: 58px; padding: 7px 12px; }
     .teacher-menu-toggle { display: grid; }
     .teacher-profile { width: 38px; padding: 3px; justify-content: center; }
     .teacher-profile b { display: none; }
     .teacher-logout { width: 36px; padding: 0; justify-content: center; }
     .teacher-logout span:last-child { display: none; }
     .teacher-breadcrumb { margin-left: 4px; font-size: 10px; }
     .topbar-controls .input-group { display: none; }
     .topbar-controls > .btn-ghost { display: none; }
     .workspace { min-height: calc(100vh - 58px); display: block; }
     .sidebar { display: flex; position: fixed; z-index: 40; left: 0; top: 58px; width: min(280px, 84vw); height: calc(100vh - 58px); min-height: 0; box-shadow: 12px 0 32px rgba(15,23,42,.10); }
     .workspace.sidebar-is-collapsed .sidebar { width: min(280px, 84vw); padding: 14px 12px; opacity: 0; visibility: hidden; transform: translateX(-105%); }
     #tabContent { padding: 0 16px 24px; }
     .class-tabs { margin: 0 -16px 18px; padding: 0 12px; min-height: 50px; }
     .class-tab { padding: 0 12px; font-size: 11px; }
     .kpi-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
     .kpi-card { padding: 10px; }
     .kpi-value { font-size: 21px; }
     .kpi-label { font-size: 9px; letter-spacing: .1px; }
     .kpi-icon { width: 28px; height: 28px; }
     .kpi-icon .ms { font-size: 17px; }
     .guru-bottom-nav { display: none !important; }
     .assignment-row { align-items: flex-start; flex-wrap: wrap; }
     .assignment-copy { min-width: calc(100% - 48px); }
     .assignment-stats { width: 100%; justify-content: flex-end; padding-left: 48px; }
     .grading-layout { grid-template-columns: minmax(0, 1fr); }
     .review-roster-list { max-height: 260px; }
     .review-content { min-height: 180px; }
     .material-card-head { flex-direction: column; }
     .material-card-head .btn { width: 100%; justify-content: center; }
     .material-builder-grid { grid-template-columns: 1fr; }
     .material-structure-panel { position: static; }
   }
   @media (min-width: 781px) and (max-width: 1100px) {
     .grading-layout { grid-template-columns: minmax(170px, .8fr) minmax(0, 1.2fr); }
     .grade-panel { grid-column: 1 / -1; }
   }
</style>

<header class="topbar">
  <div class="topbar-inner">
    <button class="teacher-menu-toggle" type="button" aria-label="Tutup menu guru" aria-expanded="true" onclick="toggleTeacherSidebar()"><span class="hamburger-icon" aria-hidden="true"><i></i><i></i><i></i></span></button>
    <a href="/" class="brand" onclick="switchTab('overview'); return false;">
      <div class="brand-badge"><span class="ms ms-fill">menu_book</span></div>
      <div>
        <div class="brand-title">SINBAR <span class="role-pill">GURU</span></div>
        <div class="brand-sub">Sistem Informatika Forum Belajar</div>
      </div>
    </a>
    <span id="teacherBreadcrumb" class="teacher-breadcrumb">Guru · Kelas saya</span>

    <div class="topbar-controls">
      <select id="classSelector" aria-label="Pilih Kelas Aktif" onchange="changeActiveClass(this.value)"></select>
      <div class="input-group">
        <span class="ms ms-sm">search</span>
        <input type="search" id="searchInput" placeholder="Cari siswa / NIS..." aria-label="Cari siswa atau NIS" style="width: 190px;" />
      </div>
      <button class="btn btn-primary" onclick="openModal('classModal')">
        <span class="ms ms-sm">add</span>
        <span>Tambah Kelas</span>
      </button>
      <button class="teacher-profile" type="button" aria-label="Profil guru"><span>G</span><b>Guru SINBAR</b></button>
      <button class="teacher-logout" type="button" onclick="teacherLogout()" aria-label="Keluar"><span class="ms ms-sm">logout</span><span>Keluar</span></button>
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
        <span class="nav-item-left"><span class="ms">home</span><span>Kelas saya</span></span>
      </button>
      <button class="nav-item" data-tab="assignments" onclick="switchTab('assignments')">
        <span class="nav-item-left"><span class="ms">fact_check</span><span>Pengumpulan masuk</span></span>
        <span class="count-pill" id="pillAssignments">0</span>
      </button>
      <button class="nav-item" data-tab="students" onclick="switchTab('students')">
        <span class="nav-item-left"><span class="ms">group</span><span>Siswa</span></span>
      </button>
      <button class="nav-item" data-tab="grades" onclick="switchTab('grades')">
        <span class="nav-item-left"><span class="ms">bar_chart</span><span>Laporan nilai</span></span>
      </button>
    </div>

    <div class="sidebar-section-title">Kelas saya</div>
    <div class="teacher-class-list" id="teacherClassList"></div>
    <button class="nav-item teacher-add-class" type="button" onclick="openModal('classModal')"><span class="nav-item-left"><span class="ms ms-sm">add</span><span>Tambah kelas atau mapel</span></span></button>

    <div class="sidebar-tip">
      <span class="ms ms-sm">lightbulb</span>
      <div>
        <strong>Alur Cepat:</strong> Ketik nilai (0&ndash;100), tekan <code>Tab</code> / <code>Enter</code>, lalu klik <em>Simpan Semua</em>.
      </div>
    </div>
  </aside>

  <main id="tabContent"></main>
</div>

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
<div class="modal-backdrop" id="studentCredentialsModal" onclick="if(event.target===this)closeModal('studentCredentialsModal')">
  <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="studentCredentialsTitle">
    <div class="card-head"><h2 id="studentCredentialsTitle">Akun siswa berhasil dibuat</h2><button class="btn btn-ghost btn-sm" onclick="closeModal('studentCredentialsModal')" aria-label="Tutup">×</button></div>
    <p class="review-muted">Simpan kredensial ini dan berikan kepada siswa. Password hanya ditampilkan sekali.</p>
    <pre id="studentCredentialsText" class="review-answer"></pre>
    <div class="teacher-editor-actions"><span></span><button class="btn btn-primary" onclick="copyStudentCredentials()">Salin kredensial</button></div>
  </div>
</div>

<div class="toast" id="toast">
  <span class="ms ms-sm" id="toastIcon">check_circle</span>
  <span id="toastText"></span>
</div>`;
