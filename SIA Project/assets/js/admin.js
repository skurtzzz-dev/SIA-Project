(() => {
  'use strict';
  const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
  const $ = (selector) => document.querySelector(selector);
  const dateNow = new Date();
  const currentDate = new Date(dateNow.getTime() - dateNow.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  $('#current-date').textContent = dateNow.toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  $('#filter-date').value = '';
  let searchTimer;

  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char]));
  const number = (value) => Number(value || 0).toLocaleString('en-PH');
  const statusClass = (status) => ({ Pending: 'pending', Done: 'done', Cancelled: 'cancelled', Rescheduled: 'rescheduled' }[status] || 'pending');
  const statusLabel = (status) => status;

  function showAlert(text, isError = false) {
    const box = $('#admin-alert');
    box.textContent = text;
    box.className = `admin-alert visible ${isError ? 'alert-error' : 'alert-success'}`;
    window.setTimeout(() => box.classList.remove('visible'), 4200);
  }

  async function requestJson(url, options = {}) {
    const response = await fetch(url, { ...options, headers: { 'Accept': 'application/json', ...(options.headers || {}) } });
    const data = await response.json();
    if (response.status === 401) { window.location.href = 'login.php'; throw new Error('Your session has expired.'); }
    if (!response.ok || !data.success) throw new Error(data.message || 'Request failed.');
    return data;
  }

  async function loadDashboard() {
    const data = await requestJson('../api/dashboard-stats.php');
    $('#stat-daily').textContent = number(data.visitors.daily);
    $('#stat-weekly').textContent = number(data.visitors.weekly);
    $('#stat-monthly').textContent = number(data.visitors.monthly);
    $('#stat-pending').textContent = number(data.statuses.Pending);
    $('#status-done').textContent = number(data.statuses.Done);
    $('#status-rescheduled').textContent = number(data.statuses.Rescheduled);
    $('#status-cancelled').textContent = number(data.statuses.Cancelled);
    const total = Object.values(data.statuses).reduce((sum, value) => sum + Number(value), 0);
    $('#status-total').textContent = number(total);
    $('#today-subtitle').textContent = 'All group visits scheduled for today.';
    $('#today-date').textContent = data.date_label;
    renderWeekly(data.weekly || []);
    renderToday(data.today_schedule || []);
    renderSources(data.organizations || [], data.organization_total || 0, data.tour_operators || []);
  }

  function renderWeekly(days) {
    const max = Math.max(1, ...days.map((day) => Number(day.visitors)));
    $('#weekly-chart').innerHTML = days.map((day) => {
      const value = Number(day.visitors);
      const height = value === 0 ? 4 : Math.max(8, Math.round((value / max) * 100));
      return `<div class="chart-column"><div class="chart-value">${number(value)}</div><div class="chart-track"><div class="chart-bar" style="height:${height}%"></div></div><span>${escapeHtml(day.label)}</span></div>`;
    }).join('');
  }

  function renderToday(rows) {
    $('#today-count').textContent = `${rows.length} ${rows.length === 1 ? 'booking' : 'bookings'}`;
    if (!rows.length) {
      $('#today-table').innerHTML = '<tr><td colspan="5" class="table-empty">There are no group visits scheduled for today.</td></tr>';
      return;
    }
    $('#today-table').innerHTML = rows.map((row) => `<tr class="${row.status === 'Done' ? 'row-done' : ''}">
        <td><strong class="time-primary">${escapeHtml(row.time_label)}</strong></td>
        <td><strong>${escapeHtml(row.organization_name)}</strong><small class="table-sub">${escapeHtml(row.organizer_name)} · ${escapeHtml(row.category)}</small><small class="table-sub">${escapeHtml(row.contact_number)} · ${escapeHtml(row.contact_email)}</small></td>
        <td>${number(row.visitor_count)}</td><td>${number(row.bus_count)}</td>
        <td><span class="status-pill ${statusClass(row.status)}">${escapeHtml(statusLabel(row.status))}</span></td>
      </tr>`).join('');
  }

  function renderSources(organizations, organizationTotal, operators) {
    const orgCount = organizationTotal || organizations.length;
    $('#org-count').textContent = `${number(orgCount)} ${orgCount === 1 ? 'group' : 'groups'}`;
    if (!organizations.length) {
      $('#org-table').innerHTML = '<tr><td colspan="5" class="table-empty">No completed visits yet. Totals appear once staff mark bookings as Done.</td></tr>';
    } else {
      $('#org-table').innerHTML = organizations.map((row, index) => `<tr>
          <td><span class="rank-badge${index < 3 ? ' top' : ''}">${index + 1}</span></td>
          <td><strong>${escapeHtml(row.name)}</strong></td>
          <td>${number(row.visits)}</td>
          <td><strong class="metric-strong">${number(row.visitors)}</strong></td>
          <td><strong class="metric-strong">${number(row.buses)}</strong></td>
        </tr>`).join('');
    }

    const top = operators[0];
    if (!top) {
      $('#top-operator').innerHTML = '<div class="operator-empty">No completed visits yet. The top tour operator appears once staff mark bookings as Done.</div>';
      $('#operator-list').innerHTML = '';
      return;
    }
    $('#top-operator').innerHTML = `
      <span class="operator-crown" aria-hidden="true">★</span>
      <span class="operator-label">TOP TOUR OPERATOR</span>
      <strong class="operator-name">${escapeHtml(top.name)}</strong>
      <div class="operator-metrics">
        <div><strong>${number(top.visitors)}</strong><small>Visitors</small></div>
        <div><strong>${number(top.buses)}</strong><small>Buses</small></div>
        <div><strong>${number(top.visits)}</strong><small>Visits</small></div>
      </div>`;
    const rest = operators.slice(1);
    $('#operator-list').innerHTML = rest.length ? rest.map((row, index) => `
        <div class="operator-row">
          <span class="operator-rank">${index + 2}</span>
          <div class="operator-row-main"><strong>${escapeHtml(row.name)}</strong><small>${number(row.buses)} buses · ${number(row.visits)} ${row.visits === 1 ? 'visit' : 'visits'}</small></div>
          <span class="operator-total">${number(row.visitors)}<small>visitors</small></span>
        </div>`).join('') : '<div class="operator-empty">No other tour operators yet.</div>';
  }

  async function loadBookings() {
    const params = new URLSearchParams();
    const date = $('#filter-date').value;
    const status = $('#filter-status').value;
    const q = $('#search-bookings').value.trim();
    const sort = $('#sort-bookings').value;
    if (date) params.set('date', date);
    if (status) params.set('status', status);
    if (q) params.set('q', q);
    if (sort) params.set('sort', sort);
    $('#bookings-table').innerHTML = '<tr><td colspan="9" class="table-empty">Loading bookings…</td></tr>';
    const data = await requestJson(`../api/admin-bookings.php?${params.toString()}`);
    renderBookings(data.bookings || []);
  }

  function renderBookings(rows) {
    $('#booking-results').textContent = `Showing ${rows.length} booking${rows.length === 1 ? '' : 's'}`;
    if (!rows.length) {
      $('#bookings-table').innerHTML = '<tr><td colspan="9" class="table-empty">No bookings match your filters.</td></tr>';
      return;
    }
    const options = [
      { value: 'Pending', label: 'Pending' },
      { value: 'Done', label: 'Confirmed' },
      { value: 'Rescheduled', label: 'Rescheduled' },
      { value: 'Cancelled', label: 'Cancelled' },
    ];
    $('#bookings-table').innerHTML = rows.map((row) => {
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
          <td><div class="row-actions"><select class="status-select" data-booking-id="${Number(row.id)}" data-current="${escapeHtml(row.status)}" aria-label="Status for ${escapeHtml(row.reference_no)}">${statusOptions}</select><button type="button" class="mark-done" data-booking-id="${Number(row.id)}" data-reference="${escapeHtml(row.reference_no)}" title="Mark as done" aria-label="Mark booking ${escapeHtml(row.reference_no)} as done"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg></button><button type="button" class="delete-booking" data-booking-id="${Number(row.id)}" data-reference="${escapeHtml(row.reference_no)}" title="Delete booking" aria-label="Delete booking ${escapeHtml(row.reference_no)}"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v5"/><path d="M14 11v5"/></svg></button></div></td>
        </tr>`;
    }).join('');
  }

  $('#bookings-table').addEventListener('change', async (event) => {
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
    doneModal.hidden = true;
    document.body.classList.remove('modal-open');
    pendingDone = null;
  }

  $('#bookings-table').addEventListener('click', (event) => {
    const button = event.target.closest('.mark-done');
    if (!button) return;
    pendingDone = button;
    doneDesc.textContent = `Booking ${button.dataset.reference || 'this booking'} will be marked as done and counted toward the museum's visitor and bus totals.`;
    doneModal.hidden = false;
    document.body.classList.add('modal-open');
    confirmDone.focus();
  });

  $('#cancel-done').addEventListener('click', closeDoneModal);
  doneModal.addEventListener('click', (event) => { if (event.target === doneModal) closeDoneModal(); });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !doneModal.hidden) closeDoneModal(); });

  confirmDone.addEventListener('click', async () => {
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
    deleteModal.hidden = true;
    document.body.classList.remove('modal-open');
    pendingDelete = null;
  }

  $('#bookings-table').addEventListener('click', (event) => {
    const button = event.target.closest('.delete-booking');
    if (!button) return;
    pendingDelete = button;
    deleteDesc.textContent = `Booking ${button.dataset.reference || 'this booking'} will be permanently removed along with its status history. This cannot be undone.`;
    deleteModal.hidden = false;
    document.body.classList.add('modal-open');
    confirmDelete.focus();
  });

  $('#cancel-delete').addEventListener('click', closeDeleteModal);
  deleteModal.addEventListener('click', (event) => { if (event.target === deleteModal) closeDeleteModal(); });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !deleteModal.hidden) closeDeleteModal(); });

  confirmDelete.addEventListener('click', async () => {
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

  $('#search-bookings').addEventListener('input', () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => loadBookings().catch((error) => showAlert(error.message, true)), 300);
  });
  $('#filter-date').addEventListener('change', () => loadBookings().catch((error) => showAlert(error.message, true)));
  $('#filter-status').addEventListener('change', () => loadBookings().catch((error) => showAlert(error.message, true)));
  $('#sort-bookings').addEventListener('change', () => loadBookings().catch((error) => showAlert(error.message, true)));
  $('#clear-filters').addEventListener('click', () => {
    $('#filter-date').value = '';
    $('#filter-status').value = '';
    $('#search-bookings').value = '';
    $('#sort-bookings').value = 'pax_desc';
    loadBookings().catch((error) => showAlert(error.message, true));
  });
  $('#refresh-dashboard').addEventListener('click', async () => {
    try { await Promise.all([loadDashboard(), loadBookings()]); showAlert('Dashboard data refreshed.'); }
    catch (error) { showAlert(error.message, true); }
  });

  Promise.all([loadDashboard(), loadBookings()]).catch((error) => showAlert(error.message, true));
})();
