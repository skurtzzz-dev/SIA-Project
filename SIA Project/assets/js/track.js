(() => {
  'use strict';

  const form = document.getElementById('track-form');
  if (!form) return;

  const lookupView = document.getElementById('track-lookup-view');
  const input = document.getElementById('track-reference');
  const button = document.getElementById('track-button');
  const result = document.getElementById('track-result');
  const errorEl = document.getElementById('track-error');
  const helpToggle = document.getElementById('track-help-toggle');
  const helpCallout = document.getElementById('track-help-callout');

  const escapeText = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  }[char]));

  const formatNumber = (value) => Number(value || 0).toLocaleString('en-PH');
  const formatVisitors = (count) => {
    const num = Number(count || 0);
    return `${formatNumber(num)} ${num === 1 ? 'visitor' : 'visitors'}`;
  };
  const formatBuses = (count) => {
    const num = Number(count || 0);
    return `${formatNumber(num)} ${num === 1 ? 'bus' : 'buses'}`;
  };

  const statusMeta = (status) => ({
    Pending: {
      cls: 'pending',
      pill: 'Pending Review',
      headline: 'Your visit request is being reviewed.',
      subtext: "The museum team is checking your requested date and schedule. You'll be notified once a decision is made.",
      timeLabel: 'Requested time slot',
      dateLabel: 'Requested date',
    },
    Rescheduled: {
      cls: 'rescheduled',
      pill: 'Rescheduled',
      headline: 'Your visit has been rescheduled.',
      subtext: 'The museum team moved this reservation to a new schedule. Please review the updated visit details below.',
      timeLabel: 'New time slot',
      dateLabel: 'New visit date',
    },
    Done: {
      cls: 'done',
      pill: 'Done',
      headline: 'Your museum visit is complete.',
      subtext: 'Thank you for visiting the museum. We hope your group had a memorable tour.',
      timeLabel: 'Time slot',
      dateLabel: 'Visit date',
    },
    Cancelled: {
      cls: 'cancelled',
      pill: 'Cancelled',
      headline: 'This visit request was cancelled.',
      subtext: 'This reservation is no longer active. You can submit a new group visit request anytime.',
      timeLabel: 'Requested time slot',
      dateLabel: 'Requested date',
    },
  }[status] || {
    cls: 'pending',
    pill: 'Pending Review',
    headline: 'Your visit request is being reviewed.',
    subtext: "The museum team is checking your requested date and schedule. You'll be notified once a decision is made.",
    timeLabel: 'Requested time slot',
    dateLabel: 'Requested date',
  });

  const icons = {
    clock: (size = 20) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3 2"></path></svg>`,
    checkCircle: (size = 20) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="m8.5 12.2 2.4 2.4 4.8-5"></path></svg>`,
    check: (size = 13) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"></path></svg>`,
    closeCircle: (size = 20) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="m15 9-6 6"></path><path d="m9 9 6 6"></path></svg>`,
    close: (size = 12) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m17 7-10 10"></path><path d="m7 7 10 10"></path></svg>`,
    calendar: (size = 18) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="17" rx="2"></rect><path d="M16 2v4"></path><path d="M8 2v4"></path><path d="M3 10h18"></path></svg>`,
    users: (size = 18) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>`,
  };

  function statusIcon(status, size) {
    if (status === 'Done') return icons.checkCircle(size);
    if (status === 'Cancelled') return icons.closeCircle(size);
    if (status === 'Rescheduled') return icons.calendar(size);
    return icons.clock(size);
  }

  function setLoading(loading) {
    button.disabled = loading;
    button.innerHTML = loading
      ? 'Checking booking… <span aria-hidden="true">◌</span>'
      : 'Check booking status <span aria-hidden="true">→</span>';
  }

  function clearError() {
    errorEl.textContent = '';
    errorEl.classList.remove('show');
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
  }

  function clearLookupNotice() {
    const existing = lookupView.querySelector('.track-empty');
    if (existing) existing.remove();
  }

  function showFieldError(message) {
    errorEl.textContent = message;
    errorEl.classList.add('show');
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', 'track-error');
    input.focus();
  }

  function showLookupView(resetInput = false) {
    result.hidden = true;
    result.innerHTML = '';
    lookupView.hidden = false;
    clearLookupNotice();
    if (resetInput) {
      input.value = '';
      clearError();
      const url = new URL(window.location.href);
      if (url.searchParams.has('reference')) {
        url.searchParams.delete('reference');
        window.history.replaceState({}, '', url.pathname + url.search);
      }
      input.focus();
    }
  }

  function showLoading() {
    lookupView.hidden = true;
    result.hidden = false;
    result.innerHTML = '<div class="track-loading"><span class="spinner" aria-hidden="true"></span><span>Checking booking status…</span></div>';
  }

  function showLookupError(message) {
    lookupView.hidden = false;
    result.hidden = true;
    result.innerHTML = '';
    clearLookupNotice();

    const box = document.createElement('div');
    box.className = 'track-empty';
    box.setAttribute('role', 'alert');
    box.innerHTML = `<strong>We could not find that booking.</strong><p>${escapeText(message)}</p><small>Check the reference and try again. It should look like MUS-YYMMDD-XXXXXX.</small>`;
    form.insertAdjacentElement('afterend', box);
    input.focus();
  }

  function buildProgress(status) {
    const isPending = status === 'Pending';
    const isCancelled = status === 'Cancelled';
    const stageClass = isPending ? 'is-stage-2' : 'is-stage-3';
    const themeClass = status === 'Done' || status === 'Rescheduled' ? 'is-confirmed' : (isCancelled ? 'is-cancelled' : '');
    const finalLabel = status === 'Done' ? 'Done' : (status === 'Cancelled' ? 'Cancelled' : 'Rescheduled');

    const steps = [
      { label: 'Received', state: 'is-done', icon: icons.check(13) },
      {
        label: 'Under Review',
        state: isPending ? 'is-current' : 'is-done',
        icon: isPending ? '' : icons.check(13),
      },
      {
        label: isPending ? 'Decision' : finalLabel,
        state: isPending ? '' : (isCancelled ? 'is-cancelled' : 'is-done'),
        icon: isPending ? '' : (isCancelled ? icons.close(12) : icons.check(13)),
      },
    ];

    return `
      <div class="track-progress-box">
        <p class="track-progress-title">Booking progress</p>
        <ol class="track-progress ${stageClass} ${themeClass}" aria-label="Booking progress">
          <span class="track-progress-fill" aria-hidden="true"></span>
          ${steps.map((step) => `
            <li class="${step.state}">
              <span class="track-progress-node" aria-hidden="true">${step.icon}</span>
              <span class="track-progress-text">${escapeText(step.label)}</span>
            </li>
          `).join('')}
        </ol>
      </div>`;
  }

  function buildVisitItems(booking, meta) {
    const start = escapeText(booking.start_time || '');
    const end = escapeText(booking.end_time || '');
    const timeRange = start && end ? `${start} – ${end}` : (start || '—');

    return `
      <div class="track-visit-grid">
        <div class="track-visit-item">
          ${icons.calendar(18)}
          <div>
            <strong>${escapeText(booking.visit_date_label || '—')}</strong>
            <small>${escapeText(meta.dateLabel)}</small>
          </div>
        </div>
        <div class="track-visit-item">
          ${icons.clock(18)}
          <div>
            <strong>${timeRange}</strong>
            <small>${escapeText(meta.timeLabel)}</small>
          </div>
        </div>
        <div class="track-visit-item">
          ${icons.users(18)}
          <div>
            <strong>${escapeText(formatVisitors(booking.visitor_count))}</strong>
            <small>Group size</small>
          </div>
        </div>
      </div>`;
  }

  function buildVisitSection(booking, status, meta) {
    if (status === 'Done' || status === 'Rescheduled') {
      return `
        <div class="track-visit-confirmed">
          <span class="track-visit-confirmed-badge" aria-hidden="true">${icons.check(14)}</span>
          <div>
            <p class="track-visit-heading">Visit details</p>
            ${buildVisitItems(booking, meta)}
          </div>
        </div>`;
    }

    return `
      <div class="track-visit-section">
        <p class="track-visit-heading">Visit details</p>
        ${buildVisitItems(booking, meta)}
      </div>`;
  }

  function buildExtraDetails(booking) {
    return `
      <dl class="track-extra-details" id="track-extra-details" hidden>
        <div><dt>Organization</dt><dd>${escapeText(booking.organization_name || '—')}</dd></div>
        <div><dt>Visitor category</dt><dd>${escapeText(booking.category || '—')}</dd></div>
        <div><dt>Contact person</dt><dd>${escapeText(booking.organizer_name || '—')}</dd></div>
        <div><dt>Buses</dt><dd>${escapeText(formatBuses(booking.bus_count))}</dd></div>
        <div><dt>Submitted on</dt><dd>${escapeText(booking.booked_at_label || '—')}</dd></div>
        <div><dt>Reference</dt><dd>${escapeText(booking.reference_no || '—')}</dd></div>
      </dl>`;
  }

  function showBooking(booking) {
    const status = String(booking.status || 'Pending');
    const meta = statusMeta(status);
    const isDecided = status === 'Done' || status === 'Rescheduled';

    lookupView.hidden = true;
    result.hidden = false;

    result.innerHTML = `
      <article class="track-status track-status-${meta.cls}">
        <div class="track-status-head">
          <div>
            <span class="track-ref-label">BOOKING REFERENCE</span>
            <strong class="track-ref-code">${escapeText(booking.reference_no)}</strong>
          </div>
          <span class="status-pill status-${meta.cls}">
            ${statusIcon(status, 15)}
            <span>${escapeText(meta.pill)}</span>
          </span>
        </div>

        <div class="track-status-panel">
          <span class="track-status-icon" aria-hidden="true">${statusIcon(status, 22)}</span>
          <div class="track-status-body">
            <h2>${escapeText(meta.headline)}</h2>
            <p class="track-status-sub">${escapeText(meta.subtext)}</p>
            ${isDecided ? '' : buildProgress(status)}
            ${buildVisitSection(booking, status, meta)}
            ${buildExtraDetails(booking)}
          </div>
        </div>

        <div class="track-actions">
          ${isDecided
            ? '<button type="button" class="track-btn-primary" data-toggle-details aria-expanded="false" aria-controls="track-extra-details">View booking details <span aria-hidden="true">→</span></button>'
            : ''}
          <a class="track-btn-outline" href="index.php">${status === 'Cancelled' ? 'Book a new visit' : 'Back to booking'}</a>
          ${isDecided
            ? ''
            : '<button type="button" class="track-btn-ghost" data-toggle-details aria-expanded="false" aria-controls="track-extra-details">View full details</button>'}
          <button type="button" class="track-btn-ghost" data-track-again>Check another reference</button>
        </div>
      </article>`;

    const detailsToggle = result.querySelector('[data-toggle-details]');
    const extraDetails = result.querySelector('#track-extra-details');
    if (detailsToggle && extraDetails) {
      detailsToggle.addEventListener('click', () => {
        const opening = extraDetails.hidden;
        extraDetails.hidden = !opening;
        detailsToggle.setAttribute('aria-expanded', String(opening));
        if (isDecided) {
          detailsToggle.innerHTML = opening
            ? 'Hide booking details'
            : 'View booking details <span aria-hidden="true">→</span>';
        } else {
          detailsToggle.textContent = opening ? 'Hide full details' : 'View full details';
        }
      });
    }

    const againBtn = result.querySelector('[data-track-again]');
    if (againBtn) {
      againBtn.addEventListener('click', () => showLookupView(true));
    }
  }

  async function track(reference) {
    clearError();
    clearLookupNotice();
    showLoading();
    setLoading(true);
    try {
      const response = await fetch(`api/booking-lookup.php?reference=${encodeURIComponent(reference)}`);
      let data = null;
      try {
        data = await response.json();
      } catch (_) {
        data = null;
      }

      if (!data) throw new Error('The server returned an unexpected response. Please try again.');
      if (!response.ok || !data.success) throw new Error(data.message || 'No booking was found with that reference number.');

      const url = new URL(window.location.href);
      url.searchParams.set('reference', reference);
      window.history.replaceState({}, '', url.pathname + url.search);

      showBooking(data.booking);
    } catch (error) {
      showLookupError(error.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  if (helpToggle && helpCallout) {
    helpToggle.addEventListener('click', () => {
      const opening = helpCallout.hidden;
      helpCallout.hidden = !opening;
      helpToggle.setAttribute('aria-expanded', String(opening));
    });
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearError();
    clearLookupNotice();
    const reference = input.value.trim().toUpperCase();

    if (!reference) {
      showFieldError('Enter your booking reference first.');
      return;
    }
    if (reference.length > 32) {
      showFieldError('Booking references are at most 32 characters.');
      return;
    }

    input.value = reference;
    track(reference);
  });

  input.addEventListener('input', () => {
    if (errorEl.classList.contains('show')) clearError();
    clearLookupNotice();
  });

  const prefill = new URLSearchParams(window.location.search).get('reference');
  if (prefill) {
    input.value = prefill.trim().toUpperCase();
    track(input.value);
  } else {
    showLookupView(false);
  }
})();
