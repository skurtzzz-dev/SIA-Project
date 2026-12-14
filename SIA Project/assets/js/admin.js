(() => {
  'use strict';
  const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
  const $ = (selector) => document.querySelector(selector);
  const on = (selector, type, handler, options) => {
    const element = $(selector);
    if (element) element.addEventListener(type, handler, options);
    return element;
  };
  const setText = (selector, value) => {
    const element = $(selector);
    if (element) element.textContent = value;
  };

  const dateNow = new Date();
  const currentDate = new Date(dateNow.getTime() - dateNow.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  setText('#current-date', dateNow.toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }));
  const dateFilter = $('#filter-date');
  if (dateFilter) dateFilter.value = '';

  let searchTimer;
  let lastDashboard = null;
  let lastBookings = [];

  window.MuseumDashboardData = window.MuseumDashboardData || {};
  window.MuseumDashboardData.dashboard = window.MuseumDashboardData.dashboard || null;
  window.MuseumDashboardData.bookings = window.MuseumDashboardData.bookings || [];

  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char]));
  const number = (value) => Number(value || 0).toLocaleString('en-PH');
  const statusClass = (status) => ({ Pending: 'pending', Done: 'done', Cancelled: 'cancelled', Rescheduled: 'rescheduled' }[status] || 'pending');
  const statusLabel = (status) => ({ Done: 'Confirmed' }[status] || status);

  function showAlert(text, isError = false) {
    const box = $('#admin-alert');
    if (!box) {
      if (isError) window.alert(text);
      return;
    }
    box.textContent = text;
    box.className = `admin-alert visible ${isError ? 'alert-error' : 'alert-success'}`;
    window.clearTimeout(showAlert.timer);
    if (!isError) box.classList.remove('alert-error');
    if (!isError) {
      showAlert.timer = window.setTimeout(() => box.classList.remove('visible'), 4200);
    }
  }
  showAlert.timer = 0;
  window.museumNotify = showAlert;
  on('#admin-alert', 'click', () => {
    const box = $('#admin-alert');
    if (box) box.classList.remove('visible');
  });

  async function requestJson(url, options = {}) {
    let response;
    try {
      response = await fetch(url, { ...options, credentials: 'same-origin', headers: { 'Accept': 'application/json', ...(options.headers || {}) } });
    } catch (_) {
      throw new Error('Unable to reach the server. Check that the web server and MySQL are running.');
    }
    let data;
    try {
      data = await response.json();
    } catch (_) {
      throw new Error('The server returned an unexpected response. Check the database connection and try again.');
    }
    if (response.status === 401) { window.location.href = 'login.php'; throw new Error('Your session has expired. Please sign in again.'); }
    if (!response.ok || !data || data.success === false) throw new Error((data && data.message) || 'Request failed.');
    return data;
  }

  async function loadDashboard() {
    const data = await requestJson('../api/dashboard-stats.php');
    lastDashboard = data;
    window.MuseumDashboardData.dashboard = data;
    const visitors = data.visitors || {};
    const statuses = data.statuses || {};
    setText('#stat-daily', number(visitors.daily));
    setText('#stat-weekly', number(visitors.weekly));
    setText('#stat-monthly', number(visitors.monthly));
    setText('#stat-pending', number(statuses.Pending));
    setText('#status-pending', number(statuses.Pending));
    setText('#status-done', number(statuses.Done));
    setText('#status-rescheduled', number(statuses.Rescheduled));
    setText('#status-cancelled', number(statuses.Cancelled));
    const total = Object.values(statuses).reduce((sum, value) => sum + Number(value || 0), 0);
    setText('#status-total', number(total));
    setText('#today-subtitle', 'All group visits scheduled for today.');
    setText('#today-date', data.date_label || '—');
    renderWeekly(data.weekly || []);
    renderToday(data.today_schedule || []);
    renderSources(data.organizations || [], data.organization_total || 0, data.tour_operators || []);
  }

  function renderWeekly(days) {
    const container = $('#weekly-chart');
    if (!container) return;
    if (!days.length) {
      container.innerHTML = '<div class="chart-empty">No visitor activity this week.</div>';
      return;
    }
    const max = Math.max(1, ...days.map((day) => Number(day.visitors)));
    container.innerHTML = days.map((day) => {
      const value = Number(day.visitors);
      const height = value === 0 ? 4 : Math.max(8, Math.round((value / max) * 100));
      return `<div class="chart-column"><div class="chart-value">${number(value)}</div><div class="chart-track"><div class="chart-bar" style="height:${height}%"></div></div><span>${escapeHtml(day.label)}</span></div>`;
    }).join('');
  }

  function renderToday(rows) {
    const table = $('#today-table');
    if (!table) return;
    setText('#today-count', `${rows.length} ${rows.length === 1 ? 'booking' : 'bookings'}`);
    if (!rows.length) {
      table.innerHTML = '<tr><td colspan="5" class="table-empty">There are no group visits scheduled for today.</td></tr>';
      return;
    }
    table.innerHTML = rows.map((row) => `<tr class="${row.status === 'Done' ? 'row-done' : ''}">
        <td><strong class="time-primary">${escapeHtml(row.time_label)}</strong></td>
        <td><strong>${escapeHtml(row.organization_name)}</strong><small class="table-sub">${escapeHtml(row.organizer_name)} · ${escapeHtml(row.category)}</small><small class="table-sub">${escapeHtml(row.contact_number)} · ${escapeHtml(row.contact_email)}</small></td>
        <td>${number(row.visitor_count)}</td><td>${number(row.bus_count)}</td>
        <td><span class="status-pill ${statusClass(row.status)}">${escapeHtml(statusLabel(row.status))}</span></td>
      </tr>`).join('');
  }

  function renderSources(organizations, organizationTotal, operators) {
    const orgCount = organizationTotal || organizations.length;
    setText('#org-count', `${number(orgCount)} ${orgCount === 1 ? 'group' : 'groups'}`);
    const orgTable = $('#org-table');
    if (orgTable) {
      if (!organizations.length) {
        orgTable.innerHTML = '<tr><td colspan="5" class="table-empty">No completed visits yet. Totals appear once staff mark bookings as Done.</td></tr>';
      } else {
        orgTable.innerHTML = organizations.map((row, index) => `<tr>
            <td><span class="rank-badge${index < 3 ? ' top' : ''}">${index + 1}</span></td>
            <td><strong>${escapeHtml(row.name)}</strong></td>
            <td>${number(row.visits)}</td>
            <td><strong class="metric-strong">${number(row.visitors)}</strong></td>
            <td><strong class="metric-strong">${number(row.buses)}</strong></td>
          </tr>`).join('');
      }
    }

    const spotlight = $('#top-operator');
    const list = $('#operator-list');
    const top = operators[0];
    if (!top) {
      if (spotlight) spotlight.innerHTML = '<div class="operator-empty">No completed visits yet. The top tour operator appears once staff mark bookings as Done.</div>';
      if (list) list.innerHTML = '';
      return;
    }
    if (spotlight) {
      spotlight.innerHTML = `
        <span class="operator-crown" aria-hidden="true">★</span>
        <span class="operator-label">TOP TOUR OPERATOR</span>
        <strong class="operator-name">${escapeHtml(top.name)}</strong>
        <div class="operator-metrics">
          <div><strong>${number(top.visitors)}</strong><small>Visitors</small></div>
          <div><strong>${number(top.buses)}</strong><small>Buses</small></div>
          <div><strong>${number(top.visits)}</strong><small>Visits</small></div>
        </div>`;
    }
    if (list) {
      const rest = operators.slice(1);
      list.innerHTML = rest.length ? rest.map((row, index) => `
          <div class="operator-row">
            <span class="operator-rank">${index + 2}</span>
            <div class="operator-row-main"><strong>${escapeHtml(row.name)}</strong><small>${number(row.buses)} buses · ${number(row.visits)} ${row.visits === 1 ? 'visit' : 'visits'}</small></div>
            <span class="operator-total">${number(row.visitors)}<small>visitors</small></span>
          </div>`).join('') : '<div class="operator-empty">No other tour operators yet.</div>';
    }
  }

  async function loadBookings() {
    const params = new URLSearchParams();
    const date = $('#filter-date') ? $('#filter-date').value : '';
    const status = $('#filter-status') ? $('#filter-status').value : '';
    const q = $('#search-bookings') ? $('#search-bookings').value.trim() : '';
    const sort = $('#sort-bookings') ? $('#sort-bookings').value : '';
    if (date) params.set('date', date);
    if (status) params.set('status', status);
    if (q) params.set('q', q);
    if (sort) params.set('sort', sort);
    const table = $('#bookings-table');
    if (table) table.innerHTML = '<tr><td colspan="9" class="table-empty">Loading bookings…</td></tr>';
    const data = await requestJson(`../api/admin-bookings.php?${params.toString()}`);
    lastBookings = data.bookings || [];
    window.MuseumDashboardData.bookings = lastBookings;
    renderBookings(lastBookings);
  }

  function renderBookings(rows) {
    const table = $('#bookings-table');
    if (!table) return;
    setText('#booking-results', `Showing ${rows.length} booking${rows.length === 1 ? '' : 's'}`);
    if (!rows.length) {
      table.innerHTML = '<tr><td colspan="9" class="table-empty">No bookings match your filters.</td></tr>';
      return;
    }
    const options = [
      { value: 'Pending', label: 'Pending' },
      { value: 'Done', label: 'Confirmed' },
      { value: 'Rescheduled', label: 'Rescheduled' },
      { value: 'Cancelled', label: 'Cancelled' },
    ];
    table.innerHTML = rows.map((row) => {
      const statusOptions = options.map((option) => {
        const selected = option.value === row.status ? 'selected' : '';
        return `<option value="${option.value}" ${selected}>${option.label}</option>`;
      }).join('');
      return `
        <tr class="${row.status === 'Done' ? 'row-done' : ''}">
          <td><strong class="reference-text">${escapeHtml(row.reference_no)}</strong></td>
          <td><strong>${escapeHtml(row.visit_date_label)}</strong><small class="table-sub">${escapeHtml(row.time_label)}</small></td>
          <td><strong>${escapeHtml(row.booked_date_label)}</strong><small class="table-sub">${escapeHtml(row.booked_time_label)}</small></td>
          <td><strong>${escapeHtml(row.organization_name)}</strong><small class="table-sub">${escapeHtml(row.category)}</small></td>
          <td>${escapeHtml(row.organizer_name)}<small class="table-sub">${escapeHtml(row.contact_number)}</small><small class="table-sub">${escapeHtml(row.contact_email)}</small></td>
          <td><strong>${number(row.visitor_count)}</strong></td>
          <td><strong>${number(row.bus_count)}</strong></td>
          <td><span class="status-pill ${statusClass(row.status)}">${escapeHtml(statusLabel(row.status))}</span></td>
          <td class="actions-col"><div class="row-actions"><select class="status-select" data-booking-id="${Number(row.id)}" data-current="${escapeHtml(row.status)}" aria-label="Status for ${escapeHtml(row.reference_no)}">${statusOptions}</select><button type="button" class="mark-done" data-booking-id="${Number(row.id)}" data-reference="${escapeHtml(row.reference_no)}" title="Mark as done" aria-label="Mark booking ${escapeHtml(row.reference_no)} as done"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg></button><button type="button" class="delete-booking" data-booking-id="${Number(row.id)}" data-reference="${escapeHtml(row.reference_no)}" title="Delete booking" aria-label="Delete booking ${escapeHtml(row.reference_no)}"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v5"/><path d="M14 11v5"/></svg></button></div></td>
        </tr>`;
    }).join('');
  }

  on('#bookings-table', 'change', async (event) => {
    const select = event.target.closest('.status-select');
    if (!select) return;
    const previous = select.dataset.current || 'Pending';
    select.disabled = true;
    try {
      await requestJson('../api/admin-bookings.php', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
        body: JSON.stringify({ id: Number(select.dataset.bookingId), status: select.value }),
      });
      select.dataset.current = select.value;
      showAlert('Booking status updated.');
      await Promise.all([loadDashboard(), loadBookings()]);
    } catch (error) {
      showAlert(error.message, true);
      select.value = previous;
    } finally {
      select.disabled = false;
    }
  });

  const doneModal = $('#done-modal');
  const doneDesc = $('#done-desc');
  const confirmDone = $('#confirm-done');
  let pendingDone = null;

  function closeDoneModal() {
    if (doneModal) doneModal.hidden = true;
    document.body.classList.remove('modal-open');
    pendingDone = null;
  }

  on('#bookings-table', 'click', (event) => {
    const button = event.target.closest('.mark-done');
    if (!button || !doneModal) return;
    pendingDone = button;
    if (doneDesc) doneDesc.textContent = `Booking ${button.dataset.reference || 'this booking'} will be marked as done and counted toward the museum's visitor and bus totals.`;
    doneModal.hidden = false;
    document.body.classList.add('modal-open');
    if (confirmDone) confirmDone.focus();
  });

  on('#cancel-done', 'click', closeDoneModal);
  if (doneModal) doneModal.addEventListener('click', (event) => { if (event.target === doneModal) closeDoneModal(); });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && doneModal && !doneModal.hidden) closeDoneModal(); });

  if (confirmDone) confirmDone.addEventListener('click', async () => {
    if (!pendingDone) return;
    const button = pendingDone;
    confirmDone.disabled = true;
    button.disabled = true;
    try {
      await requestJson('../api/admin-bookings.php', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
        body: JSON.stringify({ id: Number(button.dataset.bookingId), status: 'Done' }),
      });
      closeDoneModal();
      showAlert('Booking marked as done.');
      await Promise.all([loadDashboard(), loadBookings()]);
    } catch (error) {
      showAlert(error.message, true);
      button.disabled = false;
    } finally {
      confirmDone.disabled = false;
    }
  });

  const deleteModal = $('#delete-modal');
  const deleteDesc = $('#delete-desc');
  const confirmDelete = $('#confirm-delete');
  let pendingDelete = null;

  function closeDeleteModal() {
    if (deleteModal) deleteModal.hidden = true;
    document.body.classList.remove('modal-open');
    pendingDelete = null;
  }

  on('#bookings-table', 'click', (event) => {
    const button = event.target.closest('.delete-booking');
    if (!button || !deleteModal) return;
    pendingDelete = button;
    if (deleteDesc) deleteDesc.textContent = `Booking ${button.dataset.reference || 'this booking'} will be permanently removed along with its status history. This cannot be undone.`;
    deleteModal.hidden = false;
    document.body.classList.add('modal-open');
    if (confirmDelete) confirmDelete.focus();
  });

  on('#cancel-delete', 'click', closeDeleteModal);
  if (deleteModal) deleteModal.addEventListener('click', (event) => { if (event.target === deleteModal) closeDeleteModal(); });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && deleteModal && !deleteModal.hidden) closeDeleteModal(); });

  if (confirmDelete) confirmDelete.addEventListener('click', async () => {
    if (!pendingDelete) return;
    const button = pendingDelete;
    confirmDelete.disabled = true;
    button.disabled = true;
    try {
      await requestJson('../api/admin-bookings.php', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
        body: JSON.stringify({ id: Number(button.dataset.bookingId) }),
      });
      closeDeleteModal();
      showAlert('Booking deleted.');
      await Promise.all([loadDashboard(), loadBookings()]);
    } catch (error) {
      showAlert(error.message, true);
      button.disabled = false;
    } finally {
      confirmDelete.disabled = false;
    }
  });

  on('#search-bookings', 'input', () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => loadBookings().catch((error) => showAlert(error.message, true)), 300);
  });
  on('#filter-date', 'change', () => loadBookings().catch((error) => showAlert(error.message, true)));
  on('#filter-status', 'change', () => loadBookings().catch((error) => showAlert(error.message, true)));
  on('#sort-bookings', 'change', () => loadBookings().catch((error) => showAlert(error.message, true)));
  on('#clear-filters', 'click', () => {
    if (dateFilter) dateFilter.value = '';
    const status = $('#filter-status');
    const search = $('#search-bookings');
    const sort = $('#sort-bookings');
    if (status) status.value = '';
    if (search) search.value = '';
    if (sort) sort.value = 'pax_desc';
    loadBookings().catch((error) => showAlert(error.message, true));
  });
  on('#refresh-dashboard', 'click', async () => {
    try { await Promise.all([loadDashboard(), loadBookings()]); showAlert('Dashboard data refreshed.'); }
    catch (error) { showAlert(error.message, true); }
  });

  loadDashboard().catch((error) => {
    showAlert(error.message, true);
    const chart = $('#weekly-chart');
    if (chart) chart.innerHTML = '<div class="chart-empty">Unable to load visitor activity.</div>';
    const todayTable = $('#today-table');
    if (todayTable) todayTable.innerHTML = '<tr><td colspan="5" class="table-empty">Unable to load today\'s schedule. Refresh to try again.</td></tr>';
    const orgTable = $('#org-table');
    if (orgTable) orgTable.innerHTML = '<tr><td colspan="5" class="table-empty">Unable to load visitor sources.</td></tr>';
    const spotlight = $('#top-operator');
    if (spotlight) spotlight.innerHTML = '<div class="operator-empty">Unable to load tour operator data.</div>';
  });
  loadBookings().catch((error) => {
    showAlert(error.message, true);
    const table = $('#bookings-table');
    if (table) table.innerHTML = '<tr><td colspan="9" class="table-empty">Unable to load bookings. Refresh to try again.</td></tr>';
  });
})();
