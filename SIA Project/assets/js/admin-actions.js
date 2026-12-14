/* Standalone Export CSV / Print-PDF actions for the staff dashboard.
   Registered with event delegation so they keep working even if another
   dashboard script fails to load. Loaded before admin.js. */
(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);

  const todayString = () => {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  };

  function showToast(message, isError = false) {
    let host = $('#actions-toast');
    if (!host) {
      host = document.createElement('div');
      host.id = 'actions-toast';
      host.setAttribute('role', 'status');
      host.setAttribute('aria-live', 'polite');
      document.body.appendChild(host);
    }
    host.textContent = message;
    host.className = `admin-toast visible${isError ? ' is-error' : ''}`;
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => host.classList.remove('visible'), 4200);
  }
  showToast.timer = 0;

  const csvCell = (value) => {
    const text = String(value ?? '').replace(/\s+/g, ' ').trim();
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };

  function downloadCsv(filename, rows) {
    if (!rows || rows.length < 2) {
      showToast('There is no data to export yet.', true);
      return false;
    }
    const csv = rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    window.setTimeout(() => {
      URL.revokeObjectURL(url);
      link.remove();
    }, 1500);
    showToast('CSV exported.');
    return true;
  }

  async function fetchJson(url) {
    let response;
    try {
      response = await fetch(url, { headers: { Accept: 'application/json' }, credentials: 'same-origin' });
    } catch (_) {
      throw new Error('Unable to reach the server. Check that the web server and MySQL are running.');
    }
    let data;
    try {
      data = await response.json();
    } catch (_) {
      throw new Error('The server returned an unexpected response. Check the database connection.');
    }
    if (response.status === 401) {
      window.location.href = 'login.php';
      throw new Error('Your session has expired. Please sign in again.');
    }
    if (!response.ok || !data || data.success === false) {
      throw new Error((data && data.message) || 'The server could not complete the request.');
    }
    return data;
  }

  const cachedDashboard = () => (window.MuseumDashboardData && window.MuseumDashboardData.dashboard) || null;
  const cachedBookings = () => {
    const rows = window.MuseumDashboardData && window.MuseumDashboardData.bookings;
    return Array.isArray(rows) ? rows : null;
  };

  function dashboardRows(data) {
    const visitors = data.visitors || {};
    const statuses = data.statuses || {};
    const rows = [['Section', 'Name', 'Visits', 'Visitors', 'Buses', 'Status']];
    rows.push(['Summary', 'Visitors today', '', visitors.daily ?? 0, '', '']);
    rows.push(['Summary', 'Visitors this week', '', visitors.weekly ?? 0, '', '']);
    rows.push(['Summary', 'Visitors this month', '', visitors.monthly ?? 0, '', '']);
    rows.push(['Summary', 'Pending bookings', statuses.Pending ?? 0, '', '', '']);
    rows.push(['Summary', 'Confirmed (Done)', statuses.Done ?? 0, '', '', '']);
    rows.push(['Summary', 'Rescheduled', statuses.Rescheduled ?? 0, '', '', '']);
    rows.push(['Summary', 'Cancelled', statuses.Cancelled ?? 0, '', '', '']);
    (data.weekly || []).forEach((day) => rows.push(['Weekly activity', day.label, '', day.visitors, '', '']));
    (data.organizations || []).forEach((o) => rows.push(['School/Organization', o.name, o.visits, o.visitors, o.buses, '']));
    (data.tour_operators || []).forEach((o) => rows.push(['Tour operator', o.name, o.visits, o.visitors, o.buses, '']));
    (data.today_schedule || []).forEach((b) => rows.push(['Today schedule', `${b.time_label} · ${b.organization_name}`, '', b.visitor_count, b.bus_count, b.status]));
    return rows;
  }

  const bookingHeader = [
    'Reference', 'Visit Date', 'Visit Time', 'Booked Date', 'Booked Time',
    'Organization', 'Category', 'Organizer', 'Contact Number', 'Contact Email',
    'Visitors', 'Buses', 'Status'
  ];

  function bookingRows(bookings) {
    return [bookingHeader, ...bookings.map((b) => [
      b.reference_no, b.visit_date_label, b.time_label, b.booked_date_label, b.booked_time_label,
      b.organization_name, b.category, b.organizer_name, b.contact_number, b.contact_email,
      b.visitor_count, b.bus_count, b.status
    ])];
  }

  /* Fallback when the API and the main script are both unavailable: read
     whatever the bookings table is currently showing. */
  function bookingsFromScreen() {
    const table = $('#bookings-table');
    if (!table) return [];
    const text = (cell) => (cell ? String(cell.innerText || cell.textContent || '').replace(/\s+/g, ' ').trim() : '');
    return Array.from(table.querySelectorAll('tbody tr'))
      .filter((row) => !row.querySelector('.table-empty'))
      .map((row) => {
        const cells = row.querySelectorAll('td');
        if (cells.length < 8) return null;
        return [
          text(cells[0]), text(cells[1]), '', text(cells[2]), '',
          text(cells[3]), '', text(cells[4]), '', '',
          text(cells[5]), text(cells[6]), text(cells[7])
        ];
      })
      .filter(Boolean);
  }

  function currentBookingQuery() {
    const params = new URLSearchParams();
    const date = $('#filter-date') ? $('#filter-date').value : '';
    const status = $('#filter-status') ? $('#filter-status').value : '';
    const search = $('#search-bookings') ? $('#search-bookings').value.trim() : '';
    const sort = $('#sort-bookings') ? $('#sort-bookings').value : '';
    if (date) params.set('date', date);
    if (status) params.set('status', status);
    if (search) params.set('q', search);
    if (sort) params.set('sort', sort);
    const query = params.toString();
    return query ? `?${query}` : '';
  }

  async function exportDashboard() {
    let data = cachedDashboard();
    try {
      data = await fetchJson('../api/dashboard-stats.php');
    } catch (error) {
      if (!data) {
        showToast(error.message, true);
        return;
      }
      showToast('Server unavailable — exporting the dashboard data already on screen.', true);
    }
    downloadCsv(`museum-dashboard-${todayString()}.csv`, dashboardRows(data));
  }

  async function exportBookings() {
    const cached = cachedBookings() || [];
    let bookings = cached;
    try {
      const data = await fetchJson(`../api/admin-bookings.php${currentBookingQuery()}`);
      bookings = data.bookings || [];
    } catch (error) {
      if (cached.length) {
        showToast('Server unavailable — exporting the bookings already loaded.', true);
      } else {
        const screenRows = bookingsFromScreen();
        if (!screenRows.length) {
          showToast(error.message, true);
          return;
        }
        if (downloadCsv(`museum-bookings-${todayString()}.csv`, [bookingHeader, ...screenRows])) {
          showToast('Exported the bookings currently on screen.');
        }
        return;
      }
    }
    downloadCsv(`museum-bookings-${todayString()}.csv`, bookingRows(bookings));
  }

  function printDashboard() {
    const stamp = $('#print-generated');
    if (stamp) {
      stamp.textContent = new Date().toLocaleString('en-PH', { dateStyle: 'long', timeStyle: 'short' });
    }
    const originalTitle = document.title;
    document.title = `Museum Staff Dashboard ${todayString()}`;
    const restoreTitle = () => { document.title = originalTitle; };
    window.addEventListener('afterprint', restoreTitle, { once: true });
    window.setTimeout(restoreTitle, 60000);
    try {
      window.print();
    } catch (_) {
      restoreTitle();
      showToast('Printing is blocked in this browser. Use Ctrl+P (Cmd+P) instead.', true);
    }
  }

  document.addEventListener('click', async (event) => {
    const button = event.target && event.target.closest ? event.target.closest('#export-csv, #export-bookings-csv, #print-dashboard') : null;
    if (!button || button.disabled) return;
    event.preventDefault();
    if (button.id === 'print-dashboard') {
      printDashboard();
      return;
    }
    button.disabled = true;
    button.classList.add('is-busy');
    try {
      if (button.id === 'export-bookings-csv') {
        await exportBookings();
      } else {
        await exportDashboard();
      }
    } finally {
      button.disabled = false;
      button.classList.remove('is-busy');
    }
  });
})();
