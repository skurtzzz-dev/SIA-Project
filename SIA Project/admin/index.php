<?php
require_once __DIR__ . '/../includes/functions.php';
require_admin_page();

header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');

$asset_version = static function (string $path): string {
    $file = __DIR__ . '/../assets/' . $path;
    $modified = is_file($file) ? filemtime($file) : false;
    return (string) ($modified ?: time());
};
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="csrf-token" content="<?= e(csrf_token()) ?>">
  <title>Admin Dashboard | Intramuros Light and Sound Museum</title>
  <link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:wght@600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../assets/css/style.css?v=<?= e($asset_version('css/style.css')) ?>">
  <link rel="stylesheet" href="../assets/css/print.css?v=<?= e($asset_version('css/print.css')) ?>" media="print">
</head>
<body class="admin-page">
  <aside class="admin-sidebar">
    <a class="brand admin-brand" href="index.php"><span class="brand-mark">M</span><span><strong>Intramuros Light and Sound Museum</strong><small>ADMINISTRATION</small></span></a>
    <div class="sidebar-label">WORKSPACE</div>
    <a class="sidebar-link active" href="#overview"><span>▦</span> Overview</a>
    <a class="sidebar-link" href="#sources"><span>◈</span> Visitor sources</a>
    <a class="sidebar-link" href="#today"><span>◷</span> Today's schedule</a>
    <a class="sidebar-link" href="#bookings"><span>▤</span> Bookings</a>
    <div class="sidebar-bottom"><div class="staff-profile"><span class="avatar">A</span><span><strong><?= e($_SESSION['admin_username'] ?? 'Admin') ?></strong><small>Museum staff</small></span></div><a class="sidebar-logout" href="logout.php">Sign out <span>↗</span></a></div>
  </aside>
  <main class="admin-main">
    <div class="print-report-header">
      <div class="print-brand">
        <span class="print-mark">M</span>
        <span><strong>Intramuros Light and Sound Museum</strong><small>STAFF DASHBOARD REPORT</small></span>
      </div>
      <div class="print-meta">
        <div><span>GENERATED</span><strong id="print-generated">—</strong></div>
        <div><span>PREPARED BY</span><strong><?= e($_SESSION['admin_username'] ?? 'Admin') ?></strong></div>
      </div>
    </div>
    <header class="admin-topbar"><div><span class="eyebrow">MUSEUM OPERATIONS</span><h1>Dashboard overview</h1></div><div class="topbar-right"><button class="button button-outline button-sm no-print" id="export-csv" type="button">↓ Export CSV</button><button class="button button-primary button-sm no-print" id="print-dashboard" type="button">⎙ Print / PDF</button><span class="today-chip" id="current-date">Loading date…</span><span class="avatar avatar-small">A</span></div></header>
    <div id="admin-alert" class="admin-alert" role="status" aria-live="polite" title="Click to dismiss"></div>
    <noscript><div class="admin-alert visible alert-error">JavaScript is disabled. Enable it to load dashboard data.</div></noscript>

    <section class="admin-section" id="overview">
      <div class="section-title-row"><div><h2>Visitor overview</h2><p>Monitor attendance and reservation activity.</p></div><button class="button button-outline button-sm no-print" id="refresh-dashboard" type="button">↻ Refresh data</button></div>
      <div class="stat-grid">
        <article class="stat-card"><div class="stat-card-top"><span>Visitors today</span><span class="stat-icon warm">◷</span></div><strong id="stat-daily">—</strong><small>Scheduled today</small></article>
        <article class="stat-card"><div class="stat-card-top"><span>Visitors this week</span><span class="stat-icon blue">▦</span></div><strong id="stat-weekly">—</strong><small>Monday – Sunday</small></article>
        <article class="stat-card"><div class="stat-card-top"><span>Visitors this month</span><span class="stat-icon green">♧</span></div><strong id="stat-monthly">—</strong><small>Current calendar month</small></article>
        <article class="stat-card"><div class="stat-card-top"><span>Pending bookings</span><span class="stat-icon violet">◷</span></div><strong id="stat-pending">—</strong><small>Awaiting staff review</small></article>
      </div>
      <div class="analytics-grid">
        <section class="panel weekly-panel"><div class="panel-heading"><div><h3>Weekly visitor activity</h3><p>Visitors per day, excluding cancelled bookings.</p></div><span class="panel-tag">THIS WEEK</span></div><div id="weekly-chart" class="weekly-chart"><div class="chart-empty">Loading visitor activity…</div></div></section>
        <section class="panel status-panel"><div class="panel-heading"><div><h3>Booking status</h3><p>All reservation requests.</p></div></div><div class="status-list">
          <div class="status-line"><span><i class="status-dot dot-pending"></i>Pending</span><strong id="status-pending">—</strong></div>
          <div class="status-line"><span><i class="status-dot dot-done"></i>Confirmed</span><strong id="status-done">—</strong></div>
          <div class="status-line"><span><i class="status-dot dot-rescheduled"></i>Rescheduled</span><strong id="status-rescheduled">—</strong></div>
          <div class="status-line"><span><i class="status-dot dot-cancelled"></i>Cancelled</span><strong id="status-cancelled">—</strong></div>
        </div><div class="status-total"><span>Total reservations</span><strong id="status-total">—</strong></div></section>
      </div>
    </section>

    <section class="admin-section" id="sources">
      <div class="section-title-row"><div><h2>Visitor sources</h2><p>Which schools, organizations, and tour operators bring the most visitors and buses.</p></div><span class="panel-tag">COMPLETED VISITS</span></div>
      <div class="sources-grid">
        <section class="panel sources-panel">
          <div class="panel-heading"><div><h3>Schools &amp; organizations</h3><p>Visitors and buses brought in by each group.</p></div><span class="panel-tag" id="org-count">—</span></div>
          <div class="table-wrap"><table class="data-table sources-table"><thead><tr><th>#</th><th>SCHOOL / ORGANIZATION</th><th>VISITS</th><th>VISITORS</th><th>BUSES</th></tr></thead><tbody id="org-table"><tr><td colspan="5" class="table-empty">Loading organizations…</td></tr></tbody></table></div>
        </section>
        <section class="panel operator-panel">
          <div class="panel-heading"><div><h3>Top tour operator</h3><p>Organizer with the most visitors brought in.</p></div></div>
          <div id="top-operator" class="operator-spotlight"><div class="operator-empty">Loading tour operator…</div></div>
          <div class="operator-rest"><div class="operator-rest-title">LEADERBOARD</div><div id="operator-list" class="operator-list"></div></div>
        </section>
      </div>
    </section>

    <section class="admin-section" id="today">
      <div class="section-title-row"><div><h2>Today's schedule</h2><p id="today-subtitle">All groups scheduled for today.</p></div><div class="today-heading"><strong class="today-date" id="today-date">—</strong><span class="schedule-count" id="today-count">0 bookings</span></div></div>
      <div class="panel schedule-panel"><div class="table-wrap"><table class="data-table"><thead><tr><th>TIME</th><th>ORGANIZER / ORGANIZATION</th><th>VISITORS</th><th>BUSES</th><th>STATUS</th></tr></thead><tbody id="today-table"><tr><td colspan="5" class="table-empty">Loading today's schedule…</td></tr></tbody></table></div></div>
    </section>

    <section class="admin-section" id="bookings">
      <div class="section-title-row"><div><h2>Booking management</h2><p>Review requests and update reservation status.</p></div><div class="topbar-right no-print"><button class="button button-outline button-sm" id="export-bookings-csv" type="button">↓ Export bookings</button></div></div>
      <div class="panel bookings-panel">
        <div class="filter-bar"><label class="search-field"><span>⌕</span><input id="search-bookings" type="search" placeholder="Search reference, organization, organizer…"></label><label class="filter-field"><span>Visit date</span><input type="date" id="filter-date"></label><label class="filter-field"><span>Status</span><select id="filter-status"><option value="">All statuses</option><option>Pending</option><option value="Done">Confirmed</option><option value="Cancelled">Cancelled</option><option value="Rescheduled">Rescheduled</option></select></label><label class="filter-field"><span>Sort by</span><select id="sort-bookings"><option value="pax_desc" selected>Pax (high → low)</option><option value="pax_asc">Pax (low → high)</option><option value="visit_date_desc">Visit date (latest)</option><option value="visit_date_asc">Visit date (oldest)</option></select></label><button class="button button-outline button-sm" id="clear-filters" type="button">Clear</button></div>
        <div class="table-wrap"><table class="data-table booking-table"><thead><tr><th>REFERENCE</th><th>VISIT DATE</th><th>BOOKED DATE</th><th>ORGANIZATION</th><th>ORGANIZER / CONTACT</th><th>VISITORS</th><th>BUSES</th><th>STATUS</th><th class="actions-col">ACTIONS</th></tr></thead><tbody id="bookings-table"><tr><td colspan="9" class="table-empty">Loading bookings…</td></tr></tbody></table></div>
        <div class="table-footer"><span id="booking-results">Showing bookings</span><span>Up to 300 records displayed</span></div>
      </div>
    </section>
    <footer class="admin-footer">Intramuros Light and Sound Museum <span>•</span> Staff administration</footer>
  </main>
  <div class="modal-backdrop" id="delete-modal" hidden>
    <div class="confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="delete-title" aria-describedby="delete-desc">
      <div class="confirm-icon" aria-hidden="true">!</div>
      <h2 id="delete-title">Delete booking?</h2>
      <p id="delete-desc">This permanently removes the reservation and its status history. This cannot be undone.</p>
      <div class="confirm-actions">
        <button type="button" class="button button-outline button-sm" id="cancel-delete">Cancel</button>
        <button type="button" class="button button-danger button-sm" id="confirm-delete">Delete booking</button>
      </div>
    </div>
  </div>
  <div class="modal-backdrop" id="done-modal" hidden>
    <div class="confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="done-title" aria-describedby="done-desc">
      <div class="confirm-icon confirm-icon-success" aria-hidden="true">✓</div>
      <h2 id="done-title">Mark booking as done?</h2>
      <p id="done-desc">This will mark the booking as done and count the group's visitors and buses toward the museum totals.</p>
      <div class="confirm-actions">
        <button type="button" class="button button-outline button-sm" id="cancel-done">Cancel</button>
        <button type="button" class="button button-primary button-sm" id="confirm-done">Confirm done</button>
      </div>
    </div>
  </div>
  <script src="../assets/js/admin-actions.js?v=<?= e($asset_version('js/admin-actions.js')) ?>" defer></script>
  <script src="../assets/js/admin.js?v=<?= e($asset_version('js/admin.js')) ?>" defer></script>
  <script src="../assets/js/sound.js?v=<?= e($asset_version('js/sound.js')) ?>" defer></script>
</body>
</html>
