(() => {
  'use strict';
  const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
  const form = document.getElementById('booking-form');
  const dateInput = document.getElementById('visit-date');
  const slotsContainer = document.getElementById('slots-container');
  const selectedTime = document.getElementById('selected-time');
  const selectedBox = document.getElementById('selected-slot');
  const selectedLabel = document.getElementById('selected-slot-label');
  const message = document.getElementById('form-message');
  const submitButton = document.getElementById('submit-booking');
  const modal = document.getElementById('success-modal');
  let currentSlots = [];

  const today = new Date();
  const localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  dateInput.min = localToday;

  function escapeText(value) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char]));
  }

  function clearSelection() {
    selectedTime.value = '';
    selectedBox.hidden = true;
    selectedLabel.textContent = '';
    slotsContainer.querySelectorAll('.slot-button').forEach((button) => button.classList.remove('selected'));
  }

  function showSlotMessage(text) {
    slotsContainer.innerHTML = `<div class="slots-empty">${escapeText(text)}</div>`;
  }

  async function loadSlots(date) {
    clearSelection();
    if (!date) {
      showSlotMessage('Select a visit date to view available time slots.');
      return;
    }
    showSlotMessage('Checking the museum schedule…');
    try {
      const response = await fetch(`api/availability.php?date=${encodeURIComponent(date)}`, { headers: { 'Accept': 'application/json' } });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || 'Could not load availability.');
      currentSlots = data.slots || [];
      if (!data.is_open) {
        showSlotMessage(data.message || 'The museum is closed on this date.');
        return;
      }
      if (currentSlots.length === 0) {
        showSlotMessage(data.message || 'No available time slots for this date.');
        return;
      }
      slotsContainer.innerHTML = currentSlots.map((slot) => {
        const disabled = !slot.available;
        const status = disabled ? (slot.status === 'Booked' ? 'Booked' : 'Unavailable') : 'Available';
        return `<button type="button" class="slot-button ${disabled ? 'slot-disabled' : ''}" data-time="${escapeText(slot.start_time)}" data-label="${escapeText(slot.label)}" ${disabled ? 'disabled' : ''}><strong>${escapeText(slot.label)}</strong><small>${status}</small></button>`;
      }).join('');
    } catch (error) {
      showSlotMessage(error.message || 'Unable to retrieve available slots.');
    }
  }

  dateInput.addEventListener('change', () => loadSlots(dateInput.value));
  slotsContainer.addEventListener('click', (event) => {
    const button = event.target.closest('.slot-button:not(:disabled)');
    if (!button) return;
    clearSelection();
    button.classList.add('selected');
    selectedTime.value = button.dataset.time;
    selectedLabel.textContent = button.dataset.label;
    selectedBox.hidden = false;
  });
  document.getElementById('clear-slot').addEventListener('click', clearSelection);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    message.textContent = '';
    message.className = 'form-message';
    if (!form.reportValidity()) return;
    if (!selectedTime.value) {
      message.textContent = 'Please choose an available visit time.';
      message.classList.add('is-error');
      slotsContainer.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    const payload = Object.fromEntries(new FormData(form).entries());
    payload.visitor_count = Number(payload.visitor_count);
    payload.bus_count = Number(payload.bus_count);
    submitButton.disabled = true;
    submitButton.innerHTML = 'Submitting request… <span>◌</span>';
    try {
      const response = await fetch('api/bookings.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf, 'Accept': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || 'Could not submit your booking.');
      document.getElementById('success-reference').textContent = data.booking.reference_no;
      modal.hidden = false;
      document.body.classList.add('modal-open');
      form.reset();
      form.querySelector('[name="bus_count"]').value = '0';
      clearSelection();
      showSlotMessage('Select a visit date to view available time slots.');
      dateInput.min = localToday;
    } catch (error) {
      message.textContent = error.message || 'Something went wrong. Please try again.';
      message.classList.add('is-error');
      if (dateInput.value) loadSlots(dateInput.value);
    } finally {
      submitButton.disabled = false;
      submitButton.innerHTML = 'Submit booking request <span>→</span>';
    }
  });

  const closeModal = () => { modal.hidden = true; document.body.classList.remove('modal-open'); };
  document.getElementById('close-modal').addEventListener('click', closeModal);
  document.getElementById('done-modal').addEventListener('click', closeModal);
  modal.addEventListener('click', (event) => { if (event.target === modal) closeModal(); });
  document.getElementById('copy-reference').addEventListener('click', async () => {
    const reference = document.getElementById('success-reference').textContent;
    try {
      await navigator.clipboard.writeText(reference);
      document.getElementById('copy-reference').textContent = 'Copied!';
    } catch (_) {
      document.getElementById('copy-reference').textContent = reference;
    }
  });

  const lookupButton = document.getElementById('lookup-button');
  const lookupInput = document.getElementById('lookup-reference');
  const lookupResult = document.getElementById('lookup-result');
  async function lookupBooking() {
    const reference = lookupInput.value.trim().toUpperCase();
    if (!reference) { lookupResult.textContent = 'Enter your booking reference first.'; lookupResult.className = 'lookup-result is-error'; return; }
    lookupButton.disabled = true;
    lookupResult.textContent = 'Checking booking…';
    lookupResult.className = 'lookup-result';
    try {
      const response = await fetch(`api/booking-lookup.php?reference=${encodeURIComponent(reference)}`);
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || 'Booking not found.');
      const b = data.booking;
      lookupResult.innerHTML = `<div class="lookup-details"><strong>${escapeText(b.status)}</strong><span>${escapeText(b.organization_name)} · ${escapeText(b.visit_date_label)} · ${escapeText(b.start_time)} – ${escapeText(b.end_time)}</span><small>${escapeText(b.reference_no)} · ${escapeText(b.visitor_count)} visitors · ${escapeText(b.bus_count)} buses</small></div>`;
      lookupResult.className = 'lookup-result is-success';
    } catch (error) {
      lookupResult.textContent = error.message;
      lookupResult.className = 'lookup-result is-error';
    } finally {
      lookupButton.disabled = false;
    }
  }
  lookupButton.addEventListener('click', lookupBooking);
  lookupInput.addEventListener('keydown', (event) => { if (event.key === 'Enter') { event.preventDefault(); lookupBooking(); } });
})();
